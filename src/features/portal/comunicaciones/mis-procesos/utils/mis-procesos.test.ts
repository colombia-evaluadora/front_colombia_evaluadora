import { describe, expect, it } from "vitest"

import type { MiProceso } from "@/features/comunicaciones/procesos/api/procesos"
import {
  accionesMiProceso,
  cierreCorto,
  faltantesPostulacion,
  faltantesSubsanacion,
  plazoVencido,
  iniciales,
  retiroConVotos,
  sinAnio,
  textoConfirmacionVoto,
  subtituloMiProceso,
  visibleEnMisProcesos,
} from "./mis-procesos"

const base: MiProceso = {
  eleccion: 1,
  proceso: 1,
  procesoNombre: "P",
  nombre: "Personero estudiantil 2027",
  etapa: "POSTULACIONES",
  condicion: "NORMAL",
  postulacionHasta: "2027-05-20T20:00:00Z",
  postulacion: null,
  postulacionEstado: null,
  subsanarHasta: null,
  propuestoPor: null,
  puedePostular: false,
  puedeProponer: false,
  enPadron: false,
  canal: null,
  votacionCierre: null,
  puedeReclamar: false,
}

describe("acciones de «Mis procesos»", () => {
  it("sin postulación y con convocatoria abierta solo ofrece Postularme", () => {
    const a = accionesMiProceso({ ...base, puedePostular: true })
    expect(a).toEqual({ postular: true, completar: false, aceptar: false, rechazar: false, subsanar: false, retirar: false, votar: false })
  })

  it("En subsanación ofrece Subsanar y Retirar candidatura", () => {
    const a = accionesMiProceso({ ...base, postulacion: 5, postulacionEstado: "SUBSANACION" })
    expect(a.subsanar).toBe(true)
    expect(a.retirar).toBe(true)
  })

  it("Presentada solo se puede retirar", () => {
    const a = accionesMiProceso({ ...base, postulacion: 5, postulacionEstado: "PRESENTADA" })
    expect(a.subsanar).toBe(false)
    expect(a.retirar).toBe(true)
  })

  it("Pendiente de aceptación ofrece Aceptar y Rechazar, no Retirar", () => {
    const a = accionesMiProceso({ ...base, postulacion: 6, postulacionEstado: "PENDIENTE" })
    expect([a.aceptar, a.rechazar, a.retirar]).toEqual([true, true, false])
  })

  it("la candidatura aceptada (borrador) se completa; la lista no la oculta", () => {
    const m: MiProceso = { ...base, postulacion: 7, postulacionEstado: "BORRADOR" }
    expect(accionesMiProceso(m).completar).toBe(true)
    expect(accionesMiProceso(m).retirar).toBe(false)
    expect(visibleEnMisProcesos(m)).toBe(true)
  })

  it("Retirada, no habilitada o con la elección cerrada no se retira", () => {
    expect(accionesMiProceso({ ...base, postulacion: 5, postulacionEstado: "RETIRADA" }).retirar).toBe(false)
    expect(accionesMiProceso({ ...base, postulacion: 5, postulacionEstado: "NO_HABILITADA" }).retirar).toBe(false)
    expect(accionesMiProceso({ ...base, etapa: "CERRADA", postulacion: 5, postulacionEstado: "PRESENTADA" }).retirar).toBe(false)
  })

  it("Votar solo con la votación abierta, normal, en el padrón y sin voto", () => {
    const abierta: MiProceso = { ...base, etapa: "DECISION", enPadron: true, canal: 9 }
    expect(accionesMiProceso(abierta).votar).toBe(true)
    expect(accionesMiProceso({ ...abierta, yaVoto: true }).votar).toBe(false)
    expect(accionesMiProceso({ ...abierta, condicion: "SUSPENDIDA" }).votar).toBe(false)
    expect(accionesMiProceso({ ...abierta, cerradaEn: "2027-05-27T22:00:00Z" }).votar).toBe(false)
    expect(accionesMiProceso({ ...abierta, enPadron: false }).votar).toBe(false)
  })

  it("el retiro con la votación abierta avisa al Administrador (variante con votos)", () => {
    expect(retiroConVotos({ ...base, hayVotos: true })).toBe(true)
    expect(retiroConVotos(base)).toBe(false)
  })

  it("la lista oculta lo que no pide nada: retirada, suspendida o ya votada", () => {
    expect(visibleEnMisProcesos({ ...base, postulacion: 1, postulacionEstado: "RETIRADA" })).toBe(false)
    expect(visibleEnMisProcesos({ ...base, etapa: "DECISION", enPadron: true, canal: 3, condicion: "SUSPENDIDA" })).toBe(false)
    expect(visibleEnMisProcesos({ ...base, etapa: "DECISION", enPadron: true, canal: 3, yaVoto: true })).toBe(false)
    expect(visibleEnMisProcesos({ ...base, puedePostular: true })).toBe(true)
  })
})

describe("textos de estado", () => {
  it("la línea bajo el nombre depende del estado de la postulación", () => {
    expect(subtituloMiProceso({ ...base, postulacionEstado: "PENDIENTE", postulacion: 1 })).toBe(
      "Pendiente de aceptación de su candidatura",
    )
    expect(subtituloMiProceso({ ...base, postulacionEstado: "SUBSANACION", postulacion: 1, subsanarHasta: "2027-05-20T15:00:00Z" })).toBe(
      "Subsanación hasta 20/05",
    )
    expect(subtituloMiProceso({ ...base, postulacionEstado: "PRESENTADA", postulacion: 1, puedePostular: true })).toBe(
      "Postulaciones abiertas hasta 20/05",
    )
    expect(subtituloMiProceso({ ...base, postulacionEstado: "PRESENTADA", postulacion: 1, postulacionHasta: "2027-05-22T15:00:00Z" })).toBe(
      "Revisión hasta 22/05",
    )
    expect(subtituloMiProceso({ ...base, puedePostular: true })).toBe("Postulaciones abiertas hasta 20/05")
  })

  it("el cierre de la votación va en 24 horas, hora de Bogotá", () => {
    expect(cierreCorto("2027-05-27T22:00:00Z")).toBe("27/05 17:00")
    expect(cierreCorto(null)).toBe("—")
  })
})

describe("formularios", () => {
  const completo = { propuesta: "Más deporte", acepta: true, documentos: 1, autorizaciones: 1 }

  it("Postularme exige propuesta, documentos, aceptación y, del estudiante, la autorización del acudiente", () => {
    expect(faltantesPostulacion(completo, true)).toEqual([])
    expect(faltantesPostulacion({ ...completo, propuesta: " ", acepta: false }, true)).toEqual([
      "Propuesta o presentación",
      "Aceptación",
    ])
    expect(faltantesPostulacion({ ...completo, autorizaciones: 0 }, true)).toEqual(["Autorización del acudiente"])
    expect(faltantesPostulacion({ ...completo, autorizaciones: 0 }, false)).toEqual([])
    expect(faltantesPostulacion({ ...completo, documentos: 0 }, false)).toEqual(["Documentos exigidos"])
  })

  it("Subsanar pide un documento por requisito y se bloquea con el plazo vencido", () => {
    const reqs = [
      { requisito: "Autorización del acudiente", adjunto: true },
      { requisito: "Certificado de matrícula", adjunto: false },
    ]
    expect(faltantesSubsanacion(reqs, false)).toEqual(["Certificado de matrícula"])
    expect(faltantesSubsanacion(reqs, true)).toEqual(["Plazo vencido"])
  })

  it("el plazo vence pasada la fecha límite", () => {
    expect(plazoVencido("2027-05-20T00:00:00Z", Date.parse("2027-05-21T00:00:00Z"))).toBe(true)
    expect(plazoVencido("2027-05-20T00:00:00Z", Date.parse("2027-05-19T00:00:00Z"))).toBe(false)
    expect(plazoVencido(null)).toBe(false)
  })
})

describe("textos del voto y del retiro", () => {
  it("la confirmación nombra la opción y avisa que no se modifica", () => {
    expect(textoConfirmacionVoto("Sara Gil")).toBe("Confirme su voto: Sara Gil. No podrá modificarlo.")
    expect(textoConfirmacionVoto(null)).toBe("Confirme su voto: Voto en blanco. No podrá modificarlo.")
  })

  it("el cargo se nombra sin el año", () => {
    expect(sinAnio("Personero estudiantil 2027")).toBe("Personero estudiantil")
    expect(sinAnio("Personero estudiantil 2027 (votación suspendida)")).toBe("Personero estudiantil")
    expect(sinAnio("Representante de grupo 6°A")).toBe("Representante de grupo 6°A")
  })

  it("las iniciales del tarjetón", () => {
    expect(iniciales("Sara Gil")).toBe("SG")
    expect(iniciales("ana")).toBe("A")
  })
})
