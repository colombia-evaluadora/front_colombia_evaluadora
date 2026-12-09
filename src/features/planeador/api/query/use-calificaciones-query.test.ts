import { describe, expect, it } from "vitest"

import {
  toCalificacionEstudiante,
  toEstadoAprobacion,
  type CalificacionRow,
} from "@/features/planeador/api/query/use-calificaciones-query"
import { toRegistroResumen } from "@/features/planeador/api/query/use-registro-resumen-query"

const base: CalificacionRow = {
  pk_tactividad_estudiante: 7,
  pk_tmatricula: 70,
  nombre_estudiante: "Ana Gómez",
  instrumento: "RUBRICA",
  fecha: "2026-03-02",
  fecha_asistencia: null,
  es_formativa: false,
  pk_tasistencia: null,
  fk_tlv_tipo_asistencia: null,
  tipo_asistencia: null,
  asistencia_observacion: null,
  fk_soporte_archivo: null,
  calificacion: null,
  nota_homologada: null,
  calificable: "S",
  nota_observacion: null,
  tipo_asistencia_valor: null,
  asistencia_justificada: null,
  asistencia_editable: null,
  estado_resultado: null,
}

describe("toCalificacionEstudiante (registro de resultados)", () => {
  it("mapea las columnas nuevas", () => {
    const e = toCalificacionEstudiante({
      ...base,
      cursando: false,
      estado_matricula: "Retirado",
      registrado: true,
      tiene_adaptacion: true,
      adaptacion_instrumento: { tipo: "RUBRICA" },
      homologada: true,
      pendiente_nivelacion: true,
      nota_original: 42.5,
      tope_recuperacion: true,
      estado_aprobacion: "RECHAZADO",
      motivo_rechazo: "Sin soporte",
      es_origen_refuerzo: true,
      puede_eliminar: true,
    })
    expect(e).toMatchObject({
      cursando: false,
      estadoMatricula: "Retirado",
      registrado: true,
      tieneAdaptacion: true,
      adaptacionInstrumento: { tipo: "RUBRICA" },
      homologada: true,
      pendienteNivelacion: true,
      notaOriginal: 42.5,
      topeRecuperacion: true,
      estadoAprobacion: "RECHAZADO",
      motivoRechazo: "Sin soporte",
      esOrigenRefuerzo: true,
      puedeEliminar: true,
    })
  })

  it("sin las columnas asume Cursando y nada más", () => {
    const e = toCalificacionEstudiante(base)
    expect(e.cursando).toBe(true)
    expect(e.registrado).toBe(false)
    expect(e.puedeEliminar).toBe(false)
    expect(e.estadoAprobacion).toBeNull()
    expect(e.notaOriginal).toBeNull()
  })

  it("descarta estados de aprobación desconocidos", () => {
    expect(toEstadoAprobacion("SIN_ENVIAR")).toBe("SIN_ENVIAR")
    expect(toEstadoAprobacion("OTRO")).toBeNull()
    expect(toEstadoAprobacion(null)).toBeNull()
  })
})

describe("toRegistroResumen", () => {
  it("convierte snake a camel con ceros por defecto", () => {
    expect(
      toRegistroResumen({
        registrados: 3,
        total: 10,
        sin_registro: 7,
        completada: false,
        puede_marcar_completada: false,
        periodo_calificable: false,
        periodo_nombre: "Periodo 2",
        es_recuperacion: true,
        nota_maxima_recuperacion: 80,
        requiere_aprobacion: true,
        sin_enviar: 2,
        con_resultado: 3,
        no_cursando: 1,
        pendientes_aprobacion: null,
        tiene_espacio: true,
      }),
    ).toEqual({
      registrados: 3,
      total: 10,
      sinRegistro: 7,
      completada: false,
      puedeMarcarCompletada: false,
      periodoCalificable: false,
      periodoNombre: "Periodo 2",
      esRecuperacion: true,
      notaMaximaRecuperacion: 80,
      requiereAprobacion: true,
      sinEnviar: 2,
      conResultado: 3,
      noCursando: 1,
      pendientesAprobacion: 0,
      tieneEspacio: true,
    })
  })
})
