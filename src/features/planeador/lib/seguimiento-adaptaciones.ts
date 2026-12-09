import * as z from "zod"

import { maxLength, minLength, required } from "@/lib/forms/messages"
import { todayDateOnly } from "@/features/academic-management/commons/utils/fechas"
import type {
  AplicacionCodigo,
  CorreccionAplicacion,
  CorreccionAplicacionRow,
  EvidenciaAplicacion,
  EvidenciaAplicacionRow,
  SeguimientoAdaptacion,
  SeguimientoAdaptacionRow,
} from "@/features/planeador/api/types/seguimiento-adaptaciones"

export const RESULTADO_MIN = 10
export const RESULTADO_MAX = 2000
export const MOTIVO_CORRECCION_MAX = 1000

export const TEXTO_PENDIENTE = "Pendiente de registrar"

export function toEvidenciaAplicacion(row: EvidenciaAplicacionRow): EvidenciaAplicacion {
  return { id: row.id, tipo: row.tipo, nombre: row.nombre, url: row.url }
}

/** Solo http(s): el enlace lo escribe el docente y se pinta como `href`. */
export function urlSegura(url: string | null): string | null {
  return url && /^https?:\/\//i.test(url.trim()) ? url.trim() : null
}

export function toSeguimientoAdaptacion(row: SeguimientoAdaptacionRow): SeguimientoAdaptacion {
  return {
    id: row.pk_tactividad_adaptacion_estudiante,
    adaptacionId: row.pk_tactividad_adaptacion,
    numero: row.numero,
    tipo: row.tipo,
    descripcion: row.descripcion,
    estudiante: row.estudiante,
    aplicacionCodigo: row.aplicacion_codigo,
    aplicacion: row.aplicacion,
    fechaAplicacion: row.fecha_aplicacion,
    observacion: row.observacion,
    registradoPor: row.registrado_por,
    registradoEn: row.registrado_en,
    correcciones: row.correcciones,
    puedeRegistrar: row.puede_registrar,
    puedeCorregir: row.puede_corregir,
    evidencias: (row.evidencias ?? []).map(toEvidenciaAplicacion),
  }
}

export function toCorreccionAplicacion(row: CorreccionAplicacionRow): CorreccionAplicacion {
  return {
    id: row.pk_correccion,
    fecha: row.fecha,
    autor: row.autor,
    aplicacionAnterior: row.aplicacion_anterior,
    aplicacionNueva: row.aplicacion_nueva,
    resultadoAnterior: row.resultado_anterior,
    resultadoNuevo: row.resultado_nuevo,
    motivo: row.motivo,
  }
}

type ColorAplicacion = "success" | "info" | "destructive" | "warning"

export function colorAplicacion(codigo: AplicacionCodigo | null): ColorAplicacion {
  switch (codigo) {
    case "APLICADA":
      return "success"
    case "PARCIAL":
      return "info"
    case "NO_APLICADA":
      return "destructive"
    default:
      return "warning"
  }
}

export function textoAplicacion(fila: Pick<SeguimientoAdaptacion, "aplicacion">): string {
  return fila.aplicacion?.trim() || TEXTO_PENDIENTE
}

/** Con zona (el back manda UTC, `…Z`), en hora de Colombia; sin zona, tal cual; sin hora, solo la fecha. */
export function formatoFechaHora(valor: string | null | undefined): string {
  if (!valor) return ""
  if (/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(valor)) {
    return new Date(valor)
      .toLocaleString("en-GB", { timeZone: "America/Bogota", dateStyle: "short", timeStyle: "short" })
      .replace(",", "")
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(valor)
  if (!m) return valor
  const fecha = `${m[3]}/${m[2]}/${m[1]}`
  return m[4] ? `${fecha} ${m[4]}:${m[5]}` : fecha
}

/** «nombre · dd/MM/yyyy HH:mm»; sin nombre ni fecha, vacío. */
export function registradoPorTexto(fila: Pick<SeguimientoAdaptacion, "registradoPor" | "registradoEn">): string {
  const cuando = formatoFechaHora(fila.registradoEn)
  return [fila.registradoPor?.trim(), cuando].filter(Boolean).join(" · ")
}

export function resumenAdaptacion(fila: Pick<SeguimientoAdaptacion, "tipo" | "estudiante">): string {
  return `${fila.tipo} · ${fila.estudiante}`
}

const resultadoSchema = z
  .string()
  .trim()
  .min(1, required("El resultado observado o motivo"))
  .min(RESULTADO_MIN, minLength(RESULTADO_MIN, "El resultado observado o motivo"))
  .max(RESULTADO_MAX, maxLength(RESULTADO_MAX, "El resultado observado o motivo"))

const fechaSchema = z
  .string()
  .min(1, required("La fecha del registro de aplicación", { femenino: true }))
  .refine((valor) => valor <= todayDateOnly(), "La fecha no puede ser posterior a hoy.")

export const registrarAplicacionSchema = z.object({
  aplicacion: z.number().int().positive("Seleccione la aplicación."),
  fecha: fechaSchema,
  resultado: resultadoSchema,
  evidencias: z.array(z.string()),
})
export type RegistrarAplicacionValues = z.infer<typeof registrarAplicacionSchema>

export const corregirAplicacionSchema = z.object({
  aplicacion: z.number().int().positive("Seleccione la aplicación."),
  resultado: resultadoSchema,
  motivo: z
    .string()
    .trim()
    .min(1, required("El motivo de la corrección"))
    .min(RESULTADO_MIN, minLength(RESULTADO_MIN, "El motivo de la corrección"))
    .max(MOTIVO_CORRECCION_MAX, maxLength(MOTIVO_CORRECCION_MAX, "El motivo de la corrección")),
})
export type CorregirAplicacionValues = z.infer<typeof corregirAplicacionSchema>

type ValoresCorregibles = Pick<CorregirAplicacionValues, "aplicacion" | "resultado">

/** Cambió lo que se corrige (aplicación o resultado): sin eso no hay nada que guardar. */
export function correccionCambiaValor(inicial: ValoresCorregibles, actual: ValoresCorregibles): boolean {
  return actual.aplicacion !== inicial.aplicacion || actual.resultado.trim() !== inicial.resultado.trim()
}

/** Se escribió algo en el diálogo (también solo el motivo): decide Cancelar frente a Cerrar. */
export function correccionTieneCambios(
  inicial: ValoresCorregibles,
  actual: ValoresCorregibles & Pick<CorregirAplicacionValues, "motivo">,
): boolean {
  return correccionCambiaValor(inicial, actual) || actual.motivo.trim() !== ""
}
