import { describe, expect, it, vi } from "vitest"

import {
  avisoSolicitudes,
  balancePublicacion,
  filasListas,
  recorrerPaginas,
  formatoDecimal,
  formatoPorcentaje,
  mensajePublicacion,
  oportunidadesQueSeCierran,
  pkIntentoARevisar,
  puntajeCorregido,
  textoResultado,
  validarEvidenciaAlternativa,
  validarMotivoCorreccion,
  validarPuntosManual,
  validarResultadoAlternativa,
} from "@/features/planeador/lib/revision-cuestionario"
import type { RevisionCuestionario } from "@/features/planeador/api/types/cuestionario"

describe("evidencia de la valoración alternativa", () => {
  it("exige archivos o enlace", () => {
    expect(validarEvidenciaAlternativa(0, "  ")).toBe("Adjunte la evidencia: de uno a tres archivos o un enlace")
    expect(validarEvidenciaAlternativa(1, "")).toBeNull()
    expect(validarEvidenciaAlternativa(3, "")).toBeNull()
    expect(validarEvidenciaAlternativa(4, "")).not.toBeNull()
  })

  it("el enlace es http(s) y de hasta 500", () => {
    expect(validarEvidenciaAlternativa(0, "https://ejemplo.co/acta")).toBeNull()
    expect(validarEvidenciaAlternativa(0, "ftp://ejemplo.co")).not.toBeNull()
    expect(validarEvidenciaAlternativa(0, "no es un enlace")).not.toBeNull()
    expect(validarEvidenciaAlternativa(0, `https://e.co/${"a".repeat(500)}`)).not.toBeNull()
  })
})

describe("corrección de una valoración automática", () => {
  it("detecta si el puntaje cambió", () => {
    expect(puntajeCorregido("2,0", 2)).toBe(false)
    expect(puntajeCorregido("1,5", 2)).toBe(true)
    expect(puntajeCorregido("", 2)).toBe(true)
    expect(puntajeCorregido("", null)).toBe(false)
  })

  it("exige motivo solo si hay corrección", () => {
    expect(validarMotivoCorreccion(true, "  ")).toBe("Corregir una valoración automática exige un motivo")
    expect(validarMotivoCorreccion(true, "Error de clave")).toBeNull()
    expect(validarMotivoCorreccion(false, "")).toBeNull()
  })
})

const fila = (over: Partial<RevisionCuestionario>): RevisionCuestionario => ({
  pkTactividadEstudiante: 1,
  estudiante: "Ana",
  intentosUsados: 1,
  intentosPermitidos: 3,
  estadoRevision: "CALIFICADO",
  pkIntentoSeleccionado: 10,
  porcentaje: 80,
  estadoPublicacion: "SIN_PUBLICAR",
  esAlternativa: false,
  puedePublicar: true,
  puedeValorarAlternativa: true,
  intentos: [],
  numeroIntentoSeleccionado: 1,
  porcentajeVigente: null,
  notaHomologada: null,
  valoracion: null,
  evidencia: null,
  ...over,
})

const intento = (pk: number, estadoRevision: "CALIFICADO" | "PENDIENTE_REVISION") => ({
  pk,
  numero: pk,
  estado: "FINALIZADO" as const,
  estadoRevision,
  porcentaje: null,
  inicio: null,
  finalizadoEn: null,
})

describe("revision-cuestionario", () => {
  it("abre el intento pendiente, si no el seleccionado y si no el último", () => {
    const dos = [intento(1, "CALIFICADO"), intento(2, "PENDIENTE_REVISION")]
    expect(pkIntentoARevisar(fila({ intentos: dos, pkIntentoSeleccionado: 1 }))).toBe(2)
    expect(pkIntentoARevisar(fila({ intentos: [intento(1, "CALIFICADO")], pkIntentoSeleccionado: 1 }))).toBe(1)
    expect(pkIntentoARevisar(fila({ intentos: dos.slice(0, 1).concat(intento(3, "CALIFICADO")), pkIntentoSeleccionado: null }))).toBe(3)
    expect(pkIntentoARevisar(fila({ intentos: [], pkIntentoSeleccionado: null }))).toBeNull()
  })

  it("compone el resultado con la nota o la valoración", () => {
    expect(textoResultado(83, 8.5, null)).toBe("83 % · 8,5")
    expect(textoResultado(83, null, "Alto")).toBe("83 % · Alto")
    expect(textoResultado(83, null, null)).toBe("83 %")
    expect(textoResultado(null, 8, null)).toBe("—")
  })

  it("formatea decimales y porcentajes", () => {
    expect(formatoDecimal(2)).toBe("2,0")
    expect(formatoDecimal(null)).toBe("—")
    expect(formatoPorcentaje(83.4)).toBe("83 %")
    expect(formatoPorcentaje(null)).toBe("—")
  })

  it("cuenta las oportunidades que se cierran sin bajar de cero", () => {
    expect(oportunidadesQueSeCierran(fila({ intentosUsados: 1, intentosPermitidos: 2 }))).toBe(1)
    expect(oportunidadesQueSeCierran(fila({ intentosUsados: 3, intentosPermitidos: 2 }))).toBe(0)
  })

  it("recorre todas las páginas hasta el total", async () => {
    const pedir = vi.fn(async (page: number) => ({
      rows: Array.from({ length: page < 3 ? 2 : 1 }, (_, i) => `${page}-${i}`),
      totalCount: 5,
    }))
    expect(await recorrerPaginas(pedir)).toHaveLength(5)
    expect(pedir).toHaveBeenCalledTimes(3)
  })

  it("corta el recorrido con una página vacía", async () => {
    const pedir = vi.fn(async (page: number) => ({ rows: page === 1 ? ["a"] : [], totalCount: 10 }))
    expect(await recorrerPaginas(pedir)).toEqual(["a"])
    expect(pedir).toHaveBeenCalledTimes(2)
  })

  it("filasListas deja solo los publicables", () => {
    expect(filasListas([fila({}), fila({ puedePublicar: false })])).toHaveLength(1)
  })

  it("valida el puntaje manual entre 0 y el máximo con un decimal", () => {
    expect(validarPuntosManual("4,0", 6)).toBeNull()
    expect(validarPuntosManual("", 6)).not.toBeNull()
    expect(validarPuntosManual("6,1", 6)).toBe("Entre 0 y 6,0.")
    expect(validarPuntosManual("1,25", 6)).toBe("Un solo decimal.")
  })

  it("valida el resultado de la valoración alternativa", () => {
    expect(validarResultadoAlternativa("75,0")).toBeNull()
    expect(validarResultadoAlternativa("101")).not.toBeNull()
    expect(validarResultadoAlternativa("-1")).not.toBeNull()
  })

  it("separa publicados y pendientes de aprobación", () => {
    const balance = balancePublicacion([
      { pkTactividadEstudiante: 1, porcentaje: 80, estado: "PUBLICADO", pkSolicitud: null },
      { pkTactividadEstudiante: 2, porcentaje: 60, estado: "PENDIENTE_APROBACION", pkSolicitud: 9 },
    ])
    expect(balance).toEqual({ publicados: 1, pendientes: 1 })
    expect(mensajePublicacion(balance)).toBe("1 resultado publicado y 1 resultado enviado a aprobación.")
    expect(mensajePublicacion({ publicados: 0, pendientes: 0 })).toBe("No se publicó ningún resultado.")
  })

  it("concuerda el aviso de solicitudes con la cantidad", () => {
    expect(avisoSolicitudes(2)).toContain("se enviarán 2 solicitudes")
    expect(avisoSolicitudes(1)).toContain("se enviará 1 solicitud ")
  })
})
