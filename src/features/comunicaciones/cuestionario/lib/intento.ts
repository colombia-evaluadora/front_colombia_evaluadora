import type {
  CuestionarioEstudiante,
  PreguntaIntento,
  RespuestaIntento,
} from "@/features/comunicaciones/cuestionario/api/types"

export type AccionInicio = "REANUDAR" | "NUEVO" | null

/** W.19.CUE.1: con un intento en curso solo se reanuda; si no, nuevo intento mientras queden y esté disponible. */
export function accionInicio(c: CuestionarioEstudiante): AccionInicio {
  if (c.intentoEnCurso) return "REANUDAR"
  if (c.estado === "DISPONIBLE" && !c.oportunidadesCerradas && c.intentosUsados < c.intentosPermitidos) return "NUEVO"
  return null
}

export function esDeOpciones(tipo: string) {
  return /selecci|verdadero/i.test(tipo)
}

export function esMultiple(tipo: string) {
  return /m[uú]ltiple/i.test(tipo)
}

export function estaRespondida(p: PreguntaIntento) {
  return (p.respuestaOpciones?.length ?? 0) > 0 || Boolean(p.respuestaTexto?.trim()) || (p.archivos?.length ?? 0) > 0
}

export const esDeArchivo = (tipo: string) => tipo === "Archivo"

export const MAX_ARCHIVOS = 3

export function errorDeArchivo(file: { name: string; size: number }, adjuntos: number): string | null {
  if (adjuntos >= MAX_ARCHIVOS) return `Una respuesta admite hasta ${MAX_ARCHIVOS} archivos.`
  if (!/\.(pdf|docx?|jpg|png)$/i.test(file.name)) return "Formato no admitido: use PDF, Word, JPG o PNG."
  if (file.size > 10 * 1024 * 1024) return "El archivo supera los 10 MB."
  return null
}

/** La pregunta como la ve el estudiante: lo que acaba de marcar manda sobre lo confirmado. */
export function conBorrador(p: PreguntaIntento, b: RespuestaIntento | undefined): PreguntaIntento {
  if (!b) return p
  return { ...p, respuestaOpciones: b.opciones, respuestaTexto: b.texto, archivos: b.archivos ?? p.archivos }
}

/** Números (1-based) de las preguntas sin responder, para confirmar al finalizar. */
export function sinResponder(preguntas: PreguntaIntento[]) {
  return preguntas.flatMap((p, i) => (estaRespondida(p) ? [] : [i + 1]))
}

/** `mm:ss` (o `h:mm:ss`) del reloj del intento. */
export function formatoReloj(segundos: number) {
  const s = Math.max(0, Math.floor(segundos))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const dos = (n: number) => String(n).padStart(2, "0")
  return h > 0 ? `${h}:${dos(m)}:${dos(s % 60)}` : `${dos(m)}:${dos(s % 60)}`
}
