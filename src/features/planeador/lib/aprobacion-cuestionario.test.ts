import { describe, expect, it } from "vitest"

import type { SolicitudEstudiante } from "@/features/planeador/api/types/aprobacion"
import {
  contextoCuestionario,
  esRevisionCuestionario,
  intentoCuestionario,
  motivoCuestionario,
  resultadoAnteriorCuestionario,
  resultadoPropuestoCuestionario,
  textoAprobarCuestionario,
  textoRechazarCuestionario,
  tituloDecisionCuestionario,
} from "@/features/planeador/lib/aprobacion-cuestionario"
import { etiquetaTipoSolicitud } from "@/features/planeador/lib/solicitudes-pendientes"

const nota = (porcentaje: number, valor: number) => ({ nota: valor, porcentaje, valoracion: null })

const solicitud = (over: Partial<SolicitudEstudiante> = {}): SolicitudEstudiante => ({
  pkSolicitud: 1,
  pkActividadEstudiante: 2,
  fkMatricula: 3,
  estudiante: "Luis Mora Díaz",
  estado: "PENDIENTE",
  motivo: null,
  motivoResolucion: null,
  aprobador: null,
  fechaResolucion: null,
  anterior: nota(86, 8.6),
  propuesto: nota(64, 6.4),
  tablaObjeto: "TCUESTIONARIO_RESULTADO",
  primeraIncorporacion: false,
  cuestionario: { intento: 1, esAlternativa: false, versionAlternativa: false },
  ...over,
})

describe("resultado del cuestionario", () => {
  it("una corrección muestra «8,6 → 6,4»", () => {
    expect(resultadoAnteriorCuestionario(solicitud())).toBe("8,6")
    expect(resultadoPropuestoCuestionario(solicitud())).toEqual({ anterior: "8,6", nuevo: "6,4" })
  })

  it("la primera incorporación no trae anterior", () => {
    const primera = solicitud({ primeraIncorporacion: true, anterior: { nota: null, porcentaje: null, valoracion: null }, propuesto: nota(85, 8.5) })
    expect(resultadoAnteriorCuestionario(primera)).toBe("—")
    expect(resultadoPropuestoCuestionario(primera)).toEqual({ anterior: null, nuevo: "8,5" })
    expect(motivoCuestionario(primera)).toBe("Primera incorporación")
    expect(motivoCuestionario(solicitud())).toBe("Corrección")
  })
})

describe("intentoCuestionario", () => {
  it("nombra el intento, la versión alternativa y el medio alternativo", () => {
    expect(intentoCuestionario(solicitud())).toBe("Intento 1")
    expect(intentoCuestionario(solicitud({ cuestionario: { intento: 2, esAlternativa: false, versionAlternativa: true } }))).toBe(
      "Intento 2 · versión alternativa",
    )
    expect(intentoCuestionario(solicitud({ cuestionario: { intento: 1, esAlternativa: false, versionAlternativa: false, numeroVersion: 2 } }))).toBe(
      "Intento 1 · versión 2",
    )
    expect(intentoCuestionario(solicitud({ cuestionario: { intento: null, esAlternativa: true, versionAlternativa: false } }))).toBe(
      "Medio alternativo",
    )
  })
})

describe("textos de la decisión", () => {
  it("título con singular y plural", () => {
    expect(tituloDecisionCuestionario("aprobar", 2)).toBe("Aprobar 2 solicitudes")
    expect(tituloDecisionCuestionario("rechazar", 1)).toBe("Rechazar 1 solicitud")
  })

  it("textos de aprobar y rechazar", () => {
    expect(textoAprobarCuestionario(2)).toBe(
      "Se aprobarán las 2 solicitudes que siguen por decidir. Cada resultado se aplica y se publica desde ese momento.",
    )
    expect(textoAprobarCuestionario(1)).toContain("la solicitud que sigue")
    expect(textoRechazarCuestionario(2)).toBe(
      "Se conservará el resultado vigente de cada estudiante y no se reabrirán oportunidades. Lo que registró el Responsable de enseñanza no se borra.",
    )
  })

  it("el contexto marca el período no calificable", () => {
    expect(contextoCuestionario({ periodo: "Período 1", periodoCalificable: false })).toBe("Cuestionario en línea · Período 1 No calificable")
    expect(contextoCuestionario({ periodo: "Período 1", periodoCalificable: true })).toBe("Cuestionario en línea · Período 1")
  })
})

describe("detección del cuestionario", () => {
  it("por la tabla del objeto", () => {
    expect(esRevisionCuestionario({ solicitudes: [solicitud()] })).toBe(true)
    expect(esRevisionCuestionario({ solicitudes: [solicitud({ tablaObjeto: "TACTIVIDAD_ESTUDIANTE" })] })).toBe(false)
    expect(esRevisionCuestionario(undefined)).toBe(false)
  })

  it("el aviso de pendientes dice «Cuestionario»", () => {
    const base = { tipo: "CORRECCION_RESULTADO", tipoNombre: "", lotePorDecidir: 1, loteTotal: 1 }
    expect(etiquetaTipoSolicitud({ ...base, origen: { tabla_objeto: "TCUESTIONARIO_RESULTADO" } })).toBe("Cuestionario")
    expect(etiquetaTipoSolicitud({ ...base, origen: { tabla_objeto: "TACTIVIDAD_ESTUDIANTE" } })).toBe("Corrección de un resultado")
  })
})
