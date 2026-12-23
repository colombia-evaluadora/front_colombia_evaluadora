import { format } from "date-fns"

import { errorLargo } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import type { AtencionSenalInput } from "@/features/gestion-estudiantil/prevencion/api/types"
import { errorRecordatorios } from "@/features/gestion-estudiantil/prevencion/utils/formularios-gestion"

// Formularios de Salud mental (§9.6). Repiten las reglas del backend para marcar el campo antes de enviar;
// el 400 del servidor sigue siendo la última palabra.

export const OBSERVADO_MIN = 10
export const OBSERVADO_MAX = 500
export const NOTAS_MIN = 10
export const NOTAS_MAX = 2000
export const ACCION_MIN = 10
export const ACCION_MAX = 1000
export const MOTIVO_REMISION_MIN = 10
export const MOTIVO_REMISION_MAX = 1000
export const RESPUESTA_MAX = 3000

const iso = (fecha: Date) => format(fecha, "yyyy-MM-dd")

export interface ValoresReporte {
  estudiante: string
  fecha: Date | undefined
  tipo: string
  observado: string
}
export type ErroresReporte = Partial<Record<keyof ValoresReporte, string>>

export function validarReporte(v: ValoresReporte, ahora = new Date()): ErroresReporte {
  const e: ErroresReporte = {}
  if (!v.estudiante) e.estudiante = "El estudiante es obligatorio."
  if (!v.fecha) e.fecha = "La fecha es obligatoria."
  else if (iso(v.fecha) > iso(ahora)) e.fecha = "La fecha no puede ser posterior a hoy."
  if (!v.tipo) e.tipo = "El tipo de señal es obligatorio."
  const o = errorLargo(v.observado, OBSERVADO_MIN, OBSERVADO_MAX, "Lo observado")
  if (o) e.observado = o
  return e
}

export interface ValoresValoracionSM {
  severidad: string
  notas: string
}
export type ErroresValoracionSM = Partial<Record<keyof ValoresValoracionSM, string>>

export function validarValoracionSM(v: ValoresValoracionSM): ErroresValoracionSM {
  const e: ErroresValoracionSM = {}
  if (!v.severidad) e.severidad = "La severidad es obligatoria."
  const n = errorLargo(v.notas, NOTAS_MIN, NOTAS_MAX, "Las notas de valoración")
  if (n) e.notas = n
  return e
}

export interface ValoresAtencion {
  accion: string
  fecha: Date | undefined
  entidad: string
  // Remisión externa: solo cuentan con Entidad remitida.
  motivo: string
  /** Lo que eligió la persona; sin elegir vale la propuesta del backend. */
  esperada: Date | undefined
  motivoAjuste: string
  fechaRespuesta: Date | undefined
  respuesta: string
  recordatorios: (Date | undefined)[]
}
export type ErroresAtencion = Partial<Record<keyof ValoresAtencion, string>>

export const valoresAtencionVacios = (): ValoresAtencion => ({
  accion: "",
  fecha: new Date(),
  entidad: "",
  motivo: "",
  esperada: undefined,
  motivoAjuste: "",
  fechaRespuesta: undefined,
  respuesta: "",
  recordatorios: [],
})

/** La fecha esperada elegida difiere de la propuesta (`aaaa-mm-dd`): el backend exige el motivo del ajuste. */
export const esperadaAjustada = (v: Pick<ValoresAtencion, "esperada">, propuesta: string | null) =>
  v.esperada != null && iso(v.esperada) !== propuesta?.slice(0, 10)

/**
 * @param fechaSenal `aaaa-mm-dd` de la señal: la atención no puede ser anterior.
 * @param propuesta fecha esperada que propone el backend; null si aún no se conoce.
 */
export function validarAtencion(
  v: ValoresAtencion,
  fechaSenal: string,
  propuesta: string | null = null,
  ahora = new Date(),
): ErroresAtencion {
  const e: ErroresAtencion = {}
  const a = errorLargo(v.accion, ACCION_MIN, ACCION_MAX, "La acción realizada")
  if (a) e.accion = a
  if (!v.fecha) e.fecha = "La fecha es obligatoria."
  else if (iso(v.fecha) > iso(ahora)) e.fecha = "La fecha no puede ser posterior a hoy."
  else if (iso(v.fecha) < fechaSenal.slice(0, 10)) e.fecha = "La fecha no puede ser anterior a la de la señal."
  return v.entidad ? { ...e, ...validarRemision(v, propuesta, ahora) } : e
}

function validarRemision(v: ValoresAtencion, propuesta: string | null, ahora: Date): ErroresAtencion {
  const e: ErroresAtencion = {}
  const m = errorLargo(v.motivo, MOTIVO_REMISION_MIN, MOTIVO_REMISION_MAX, "El motivo de la remisión")
  if (m) e.motivo = m
  if (v.esperada && v.fecha && iso(v.esperada) <= iso(v.fecha)) e.esperada = "Debe ser posterior a la fecha de la atención."
  if (esperadaAjustada(v, propuesta)) {
    const a = errorLargo(v.motivoAjuste, MOTIVO_REMISION_MIN, MOTIVO_REMISION_MAX, "El motivo del ajuste")
    if (a) e.motivoAjuste = a
  }
  const respuesta = v.respuesta.trim()
  if (v.fechaRespuesta) {
    if (iso(v.fechaRespuesta) > iso(ahora)) e.fechaRespuesta = "La fecha de respuesta no puede ser posterior a hoy."
    else if (v.fecha && iso(v.fechaRespuesta) < iso(v.fecha))
      e.fechaRespuesta = "La fecha de respuesta no puede ser anterior a la de la atención."
    if (!respuesta) e.respuesta = "La respuesta recibida es obligatoria si hay fecha de respuesta."
  } else if (respuesta) e.fechaRespuesta = "Indique la fecha de la respuesta recibida."
  const r = v.fechaRespuesta ? undefined : errorRecordatorios(v.recordatorios, ahora)
  if (r) e.recordatorios = r
  return e
}

/** Cuerpo de `POST /atenciones`: sin Entidad remitida no viaja nada de la remisión. Con los valores ya validados. */
export function atencionParaBackend(id: number, v: ValoresAtencion, propuesta: string | null): AtencionSenalInput {
  const base = { id, ACCION: v.accion.trim(), FK_ENTIDAD: v.entidad ? Number(v.entidad) : null, FECHA: iso(v.fecha as Date) }
  if (!v.entidad) return base
  const recordatorios = v.recordatorios.filter((d): d is Date => d != null).map(iso)
  return {
    ...base,
    MOTIVO: v.motivo.trim(),
    ...(v.esperada && esperadaAjustada(v, propuesta)
      ? { FECHA_ESPERADA: iso(v.esperada), MOTIVO_AJUSTE: v.motivoAjuste.trim() }
      : {}),
    ...(v.fechaRespuesta
      ? { FECHA_RESPUESTA: iso(v.fechaRespuesta), RESPUESTA: v.respuesta.trim() }
      : recordatorios.length > 0
        ? { RECORDATORIOS: recordatorios }
        : {}),
  }
}

export const esSeveridadCritica = (codigo: string | undefined) => codigo === "CRITICO" || codigo === "VITAL"
