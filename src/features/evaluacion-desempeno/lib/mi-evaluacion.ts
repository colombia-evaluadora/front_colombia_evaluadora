import type { EstadoCompromiso, EstadoEvaluacion, TipoRecurso } from "@/features/evaluacion-desempeno/api/types"
import { extension } from "@/features/evaluacion-desempeno/lib/ficha"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

/**
 * Reglas puras de Mi evaluación (D.6; contrato §7), compartidas con el mock: los textos del resumen del evaluado, qué
 * recursos puede presentar y los límites de sus formularios (recurso, solicitud sobre el evaluador, observaciones del
 * seguimiento). El back los calcula y los manda ya resueltos; el front valida con los mismos límites mientras se
 * escribe.
 */

// --- Límites de los formularios (D.6.MIE.3, 4 y 12) -------------------------------------------------------------

export const MOTIVOS_RECURSO_MAX = 3000
export const MAX_SOPORTES_RECURSO = 5
/** PDF, imágenes y documentos de oficina (D.6.MIE.3). */
export const EXTENSIONES_SOPORTE_RECURSO = ["pdf", "jpg", "jpeg", "png", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "odt", "ods", "odp"]
export const CAUSAL_SOLICITUD_MAX = 1000
export const MAX_SOPORTES_SOLICITUD = 3
/** PDF e imágenes (D.6.MIE.4, como el impedimento de D.3.SOL.3). */
export const EXTENSIONES_SOPORTE_SOLICITUD = ["pdf", "jpg", "jpeg", "png"]
export const MAX_MB_SOPORTE_MI_EVALUACION = 10

/** Plazo para resolver un recurso (Regla 9: días hábiles desde su presentación). */
export const DIAS_RESOLVER_RECURSO = 15
/** Texto del modal Presentar recurso y de la respuesta del back (D.6.MIE.3). */
export const TEXTO_PLAZO_RECURSO = `Se resolverá en ${DIAS_RESOLVER_RECURSO} días hábiles desde su presentación.`

/** Un soporte que no se acepta: tipo no admitido o más de 10 MB. Devuelve el mensaje o null. */
export function problemaSoporte(f: { name: string; size: number }, extensiones: string[]): string | null {
  if (!extensiones.includes(extension(f.name))) return `${f.name} no es de un tipo admitido.`
  if (f.size > MAX_MB_SOPORTE_MI_EVALUACION * 1024 * 1024) return `${f.name} supera los ${MAX_MB_SOPORTE_MI_EVALUACION} MB.`
  return null
}

// --- Recursos ---------------------------------------------------------------------------------------------------

/**
 * Tipos de recurso que el evaluado puede presentar ahora (D.6.MIE.3): reposición y apelación proceden con la
 * evaluación Notificada y dentro del plazo para interponer recursos; cada tipo se presenta una vez.
 */
export function tiposRecursoPermitidos(p: { estado: EstadoEvaluacion; hoy: string; recursoHasta: string | null; presentados: TipoRecurso[] }): TipoRecurso[] {
  if (p.estado !== "NOTIFICADA" || !p.recursoHasta || p.hoy > p.recursoHasta) return []
  return (["REPOSICION", "APELACION"] as const).filter((t) => !p.presentados.includes(t))
}

// --- Textos del resumen del evaluado (D.6.MIE.1) ----------------------------------------------------------------

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

/**
 * «1 concertado, 1 por aceptar» (D.6.MIE.1): los concertados, los que esperan que una de las partes los acepte (En
 * concertación) y los devueltos. Sin compromisos, «Aún no hay compromisos».
 */
export function resumenCompromisos(estados: EstadoCompromiso[]): string {
  const n = (e: EstadoCompromiso) => estados.filter((x) => x === e).length
  const partes = [
    ...(n("CONCERTADO") ? [plural(n("CONCERTADO"), "concertado", "concertados")] : []),
    ...(n("EN_CONCERTACION") ? [`${n("EN_CONCERTACION")} por aceptar`] : []),
    ...(n("DEVUELTO") ? [plural(n("DEVUELTO"), "devuelto", "devueltos")] : []),
  ]
  return partes.length ? partes.join(", ") : "Aún no hay compromisos"
}

/**
 * «Seguimiento I registrado el 12/06/2026» (D.6.MIE.1): los seguimientos ya registrados, separados por punto y coma.
 * Sin ninguno, «Aún no hay seguimientos registrados».
 */
export function resumenSeguimientos(items: { etapa: string; registrado: boolean; fecha: string | null }[]): string {
  const registrados = items.filter((s) => s.registrado)
  if (!registrados.length) return "Aún no hay seguimientos registrados"
  return registrados.map((s) => `${s.etapa} registrado el ${fecha(s.fecha)}`).join("; ")
}

/** Recurso que abre «Ver el recurso»: el del aviso, o sea el pendiente si lo hay y, si no, el último resuelto. */
export function recursoDelAviso(mi: { recursoPresentado: { id: number | null } | null; recursoResuelto: { id: number } | null }): number | null {
  return mi.recursoPresentado ? mi.recursoPresentado.id : (mi.recursoResuelto?.id ?? null)
}
