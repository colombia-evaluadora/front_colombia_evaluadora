import { describe, expect, it } from "vitest"

import {
  accionesFilaTerritorial,
  autoria,
  enumerar,
  etapaActual,
  pendientesEvaluacion,
  pestanasFicha,
  plazoEtapa,
  problemaArchivoEvidencia,
  type EtapaRegla,
} from "@/features/evaluacion-desempeno/lib/ficha"

/** Cronograma 2026 · A congelado en el ciclo de IE Central (D.1.CIC.5). */
const ETAPAS: EtapaRegla[] = [
  { id: 11, tipo: "PLANEACION", nombre: "Planeación", inicio: "2026-02-03", fin: "2026-02-28" },
  { id: 12, tipo: "SEGUIMIENTO", nombre: "Seguimiento I", inicio: "2026-06-01", fin: "2026-06-30" },
  { id: 13, tipo: "SEGUIMIENTO", nombre: "Seguimiento II", inicio: "2026-09-01", fin: "2026-09-30" },
  { id: 14, tipo: "VALORACION_INTERMEDIA", nombre: "Valoración intermedia", inicio: "2026-10-01", fin: "2026-10-15" },
  { id: 15, tipo: "VALORACION_FINAL", nombre: "Valoración final", inicio: "2026-11-10", fin: "2026-11-30" },
  { id: 16, tipo: "NOTIFICACION_RECURSOS", nombre: "Notificación y recursos", inicio: "2026-11-25", fin: "2026-12-18" },
]
const HOY = "2026-12-04"
const soloSeguimientoI = [
  { etapaId: 12, registrado: true },
  { etapaId: 13, registrado: false },
]
const ambos = [
  { etapaId: 12, registrado: true },
  { etapaId: 13, registrado: true },
]

describe("pestañas de la ficha (contrato §4.2)", () => {
  const base = { estado: "EN_SEGUIMIENTO" as const, conCompromisos: true, esRector: false }

  it("el evaluador En seguimiento ve las seis de D.2.FIC.1, sin Notificación ni Plan", () => {
    expect(pestanasFicha({ ...base, funcion: "EVALUADOR" })).toEqual([
      "RESUMEN",
      "COMPROMISOS",
      "EVIDENCIAS",
      "SEGUIMIENTOS",
      "VALORACION_PRELIMINAR",
      "VALORACION",
    ])
  })

  it("después de la valoración final aparecen Notificación y Plan para el evaluador", () => {
    expect(pestanasFicha({ ...base, funcion: "EVALUADOR", estado: "VALORADA" })).toContain("NOTIFICACION")
    expect(pestanasFicha({ ...base, funcion: "EVALUADOR", estado: "VALORADA" })).toContain("PLAN")
  })

  it("el apoyo no recibe Valoración ni Plan (D.2.FIC.14a), y nadie recibe la preliminar en el ciclo de rectores", () => {
    expect(pestanasFicha({ ...base, funcion: "APOYO", estado: "VALORADA" })).toEqual([
      "RESUMEN",
      "COMPROMISOS",
      "EVIDENCIAS",
      "SEGUIMIENTOS",
      "VALORACION_PRELIMINAR",
    ])
    expect(pestanasFicha({ ...base, funcion: "EVALUADOR", esRector: true })).not.toContain("VALORACION_PRELIMINAR")
  })

  it("el superior ve la Notificación desde Notificada, nunca la Valoración", () => {
    expect(pestanasFicha({ ...base, funcion: "SUPERIOR", estado: "EN_RECURSO" })).toEqual([
      "RESUMEN",
      "COMPROMISOS",
      "EVIDENCIAS",
      "SEGUIMIENTOS",
      "NOTIFICACION",
    ])
    expect(pestanasFicha({ ...base, funcion: "SUPERIOR", estado: "EN_RECURSO" })).not.toContain("VALORACION")
  })

  it("el evaluado (Mi evaluación) tiene Valoración, Plan y anteriores, nunca la Notificación; sin etapa de compromisos no hay pestaña", () => {
    expect(pestanasFicha({ ...base, funcion: "EVALUADO", conCompromisos: false })).toEqual([
      "RESUMEN",
      "EVIDENCIAS",
      "SEGUIMIENTOS",
      "VALORACION",
      "PLAN",
      "ANTERIORES",
    ])
  })
})

describe("etapa actual (D.2.LIS.1)", () => {
  it("Juan Ramírez sigue en el Seguimiento II que no registró, aunque la etapa venció", () => {
    expect(etapaActual("EN_SEGUIMIENTO", ETAPAS, soloSeguimientoI, HOY)?.nombre).toBe("Seguimiento II")
  })

  it("con los seguimientos registrados, la valoración final (Sandra Pineda)", () => {
    expect(etapaActual("EN_SEGUIMIENTO", ETAPAS, ambos, HOY)).toMatchObject({ nombre: "Valoración final", fin: "2026-11-30" })
  })

  it("antes de la primera etapa de seguimiento, la etapa en curso", () => {
    expect(etapaActual("EN_SEGUIMIENTO", ETAPAS, [], "2026-02-10")?.nombre).toBe("Planeación")
  })

  it("Valorada, Notificada y En recurso están en Notificación y recursos; En firme, en ninguna", () => {
    expect(etapaActual("VALORADA", ETAPAS, ambos, HOY)?.fin).toBe("2026-12-18")
    expect(etapaActual("EN_RECURSO", ETAPAS, ambos, HOY)?.nombre).toBe("Notificación y recursos")
    expect(etapaActual("EN_FIRME", ETAPAS, ambos, HOY)).toBeNull()
  })
})

describe("pendientes (D.2.FIC.1)", () => {
  it("Juan Ramírez: «2 (un seguimiento y una evidencia por aportar)»", () => {
    const p = pendientesEvaluacion({
      estado: "EN_SEGUIMIENTO",
      etapas: ETAPAS,
      seguimientos: soloSeguimientoI,
      compromisos: [
        { estado: "CONCERTADO", evidenciaAportada: false },
        { estado: "EN_CONCERTACION", evidenciaAportada: false },
      ],
      hoy: HOY,
    })
    expect(p).toEqual({ cantidad: 2, detalle: "un seguimiento y una evidencia por aportar" })
  })

  it("Sandra Pineda: dos evidencias y la valoración final", () => {
    const p = pendientesEvaluacion({
      estado: "EN_SEGUIMIENTO",
      etapas: ETAPAS,
      seguimientos: ambos,
      compromisos: [
        { estado: "CONCERTADO", evidenciaAportada: false },
        { estado: "CONCERTADO", evidenciaAportada: false },
      ],
      hoy: HOY,
    })
    expect(p).toEqual({ cantidad: 3, detalle: "2 evidencias por aportar y la valoración final" })
  })

  it("los seguimientos de etapas que no han empezado no cuentan", () => {
    const p = pendientesEvaluacion({ estado: "EN_SEGUIMIENTO", etapas: ETAPAS, seguimientos: [], compromisos: [], hoy: "2026-06-15" })
    expect(p).toEqual({ cantidad: 1, detalle: "un seguimiento" })
  })

  it("Valorada: la notificación; En recurso: la decisión; En firme y excluida: nada", () => {
    const sin = { etapas: ETAPAS, seguimientos: ambos, compromisos: [], hoy: HOY }
    expect(pendientesEvaluacion({ ...sin, estado: "VALORADA" })).toEqual({ cantidad: 1, detalle: "la notificación" })
    expect(pendientesEvaluacion({ ...sin, estado: "EN_RECURSO" }).cantidad).toBe(1)
    expect(pendientesEvaluacion({ ...sin, estado: "EN_FIRME" })).toEqual({ cantidad: 0, detalle: null })
    expect(pendientesEvaluacion({ ...sin, estado: "EXCLUIDA" }).cantidad).toBe(0)
  })
})

describe("textos y archivos", () => {
  it("enumera en español y escribe la autoría", () => {
    expect(enumerar(["a"])).toBe("a")
    expect(enumerar(["a", "b", "c"])).toBe("a, b y c")
    expect(autoria({ nombre: "Carmen Medina", funcion: "APOYO" })).toBe("Carmen Medina (apoyo)")
    expect(autoria({ nombre: "Martha López", funcion: "EVALUADOR" })).toBe("Martha López (evaluador)")
  })

  it("rechaza ejecutables y archivos de más de 10 MB como evidencia", () => {
    expect(problemaArchivoEvidencia({ name: "acta.pdf", size: 1000 })).toBeNull()
    expect(problemaArchivoEvidencia({ name: "instalar.EXE", size: 1000 })).toMatch(/ejecutable/)
    expect(problemaArchivoEvidencia({ name: "video.mp4", size: 11 * 1024 * 1024 })).toMatch(/10 MB/)
  })
})

describe("accionesFilaTerritorial", () => {
  it("sin función en el caso, solo las territoriales; con función, también las suyas", () => {
    expect(accionesFilaTerritorial(null)).toEqual(["ficha", "reasignar", "autoridad"])
    expect(accionesFilaTerritorial("SUPERIOR")).toEqual(["ficha", "anular", "reasignar", "autoridad"])
    expect(accionesFilaTerritorial("EVALUADOR")).toEqual(["ficha", "seguimiento", "evidencia", "valoracion", "anular", "reasignar", "autoridad"])
  })
})

describe("plazoEtapa", () => {
  const hasta = "2026-12-22"
  it("el último día sigue en plazo y al siguiente ya venció", () => {
    expect(plazoEtapa({ hasta, estado: "EN_SEGUIMIENTO", hoy: "2026-12-22" })).toBe("hasta el 22/12/2026")
    expect(plazoEtapa({ hasta, estado: "EN_SEGUIMIENTO", hoy: "2026-12-23" })).toBe("venció el 22/12/2026 y está pendiente de registrar")
    expect(plazoEtapa({ hasta, estado: "NOTIFICADA", hoy: "2026-12-23" })).toBe("venció el 22/12/2026")
  })
})
