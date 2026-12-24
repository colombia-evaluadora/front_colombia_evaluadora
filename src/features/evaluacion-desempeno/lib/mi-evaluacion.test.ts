import { describe, expect, it } from "vitest"

import {
  EXTENSIONES_SOPORTE_RECURSO,
  EXTENSIONES_SOPORTE_SOLICITUD,
  problemaSoporte,
  recursoDelAviso,
  resumenCompromisos,
  resumenSeguimientos,
  tiposRecursoPermitidos,
} from "@/features/evaluacion-desempeno/lib/mi-evaluacion"

describe("resumen del evaluado (D.6.MIE.1)", () => {
  it("cuenta los compromisos como la pantalla", () => {
    expect(resumenCompromisos(["CONCERTADO", "EN_CONCERTACION"])).toBe("1 concertado, 1 por aceptar")
    expect(resumenCompromisos(["CONCERTADO", "CONCERTADO", "DEVUELTO"])).toBe("2 concertados, 1 devuelto")
    expect(resumenCompromisos([])).toBe("Aún no hay compromisos")
  })

  it("lista los seguimientos registrados", () => {
    expect(
      resumenSeguimientos([
        { etapa: "Seguimiento I", registrado: true, fecha: "2026-06-12" },
        { etapa: "Seguimiento II", registrado: false, fecha: null },
      ]),
    ).toBe("Seguimiento I registrado el 12/06/2026")
    expect(resumenSeguimientos([{ etapa: "Seguimiento I", registrado: false, fecha: null }])).toBe("Aún no hay seguimientos registrados")
  })
})

describe("recursos (D.6.MIE.3)", () => {
  const base = { estado: "NOTIFICADA" as const, hoy: "2026-12-04", recursoHasta: "2026-12-09", presentados: [] }

  it("reposición y apelación proceden con la evaluación notificada y dentro del plazo", () => {
    expect(tiposRecursoPermitidos(base)).toEqual(["REPOSICION", "APELACION"])
    expect(tiposRecursoPermitidos({ ...base, estado: "EN_SEGUIMIENTO" })).toEqual([])
    expect(tiposRecursoPermitidos({ ...base, estado: "EN_RECURSO" })).toEqual([])
    expect(tiposRecursoPermitidos({ ...base, hoy: "2026-12-10" })).toEqual([])
  })

  it("cada tipo se presenta una vez", () => {
    expect(tiposRecursoPermitidos({ ...base, presentados: ["REPOSICION"] })).toEqual(["APELACION"])
  })

  it("soportes: documentos de oficina en el recurso, solo PDF e imágenes en la solicitud, hasta 10 MB", () => {
    expect(problemaSoporte({ name: "acta.docx", size: 100 }, EXTENSIONES_SOPORTE_RECURSO)).toBeNull()
    expect(problemaSoporte({ name: "acta.docx", size: 100 }, EXTENSIONES_SOPORTE_SOLICITUD)).toMatch(/tipo/)
    expect(problemaSoporte({ name: "a.pdf", size: 11 * 1024 * 1024 }, EXTENSIONES_SOPORTE_SOLICITUD)).toMatch(/10 MB/)
    expect(problemaSoporte({ name: "virus.exe", size: 1 }, EXTENSIONES_SOPORTE_RECURSO)).not.toBeNull()
  })
})

describe("recursoDelAviso", () => {
  it("abre el pendiente antes que el último resuelto", () => {
    expect(recursoDelAviso({ recursoPresentado: { id: 4 }, recursoResuelto: { id: 2 } })).toBe(4)
    expect(recursoDelAviso({ recursoPresentado: null, recursoResuelto: { id: 2 } })).toBe(2)
    // Sin el id del pendiente no se ofrece otro recurso en su lugar.
    expect(recursoDelAviso({ recursoPresentado: { id: null }, recursoResuelto: { id: 2 } })).toBeNull()
    expect(recursoDelAviso({ recursoPresentado: null, recursoResuelto: null })).toBeNull()
  })
})
