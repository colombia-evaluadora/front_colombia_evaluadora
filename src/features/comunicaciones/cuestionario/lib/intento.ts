import type { CuestionarioEstudiante, PreguntaIntento } from "@/features/comunicaciones/cuestionario/api/types"

export type AccionInicio = "REANUDAR" | "NUEVO" | null

/** W.19.CUE.1: con un intento en curso solo se reanuda; si no, nuevo intento mientras queden y esté disponible. */
export function accionInicio(c: CuestionarioEstudiante): AccionInicio {
  if (c.intentoEnCurso) return "REANUDAR"
  if (c.estado === "DISPONIBLE" && c.intentosUsados < c.intentosPermitidos) return "NUEVO"
  return null
}

export function esDeOpciones(tipo: string) {
  return /selecci|verdadero/i.test(tipo)
}

export function esMultiple(tipo: string) {
  return /m[uú]ltiple/i.test(tipo)
}

export function estaRespondida(p: PreguntaIntento) {
  return (p.respuestaOpciones?.length ?? 0) > 0 || Boolean(p.respuestaTexto?.trim())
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
