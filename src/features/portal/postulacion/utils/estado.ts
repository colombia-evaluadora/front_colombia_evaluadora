import { format, parseISO } from "date-fns"

import type {
  EstadoPostulacion,
  Postulacion,
  PostulacionVigente,
  RegistradaPor,
} from "@/features/portal/postulacion/api/types"

export type VistaPostulacion =
  | "formulario"
  | "vigente"
  | "resultados"
  | "origen"
  | "sin-postulacion"
  | "sin-convocatoria"

type ColorChip = "info" | "success" | "warning" | "neutral"

const ESTADOS_FINALES: EstadoPostulacion[] = ["ANULADA", "DESCARTADA", "NO_SELECCIONADA"]

const ETIQUETA_ESTADO: Record<EstadoPostulacion, string> = {
  INSCRITO: "Inscrito",
  EN_LISTA_ESPERA: "En lista de espera",
  REGISTRADO: "Registrado",
  ADSCRITO: "Adscrito",
  NO_SELECCIONADA: "No seleccionada",
  DESCARTADA: "Descartada",
  RETIRADA: "Retirada",
  ANULADA: "Anulada",
}

const COLOR_ESTADO: Record<EstadoPostulacion, ColorChip> = {
  INSCRITO: "info",
  EN_LISTA_ESPERA: "warning",
  REGISTRADO: "success",
  ADSCRITO: "success",
  NO_SELECCIONADA: "neutral",
  DESCARTADA: "neutral",
  RETIRADA: "neutral",
  ANULADA: "neutral",
}

const REGISTRADA_POR: Record<RegistradaPor, string> = {
  ESTUDIANTE: "el estudiante",
  ACUDIENTE: "el acudiente",
  ESTABLECIMIENTO: "el establecimiento",
}

/** `yyyy-MM-dd` → "15/02/2027". */
export const fechaCorta = (dia: string | null | undefined) =>
  dia ? format(parseISO(dia.slice(0, 10)), "dd/MM/yyyy") : ""

const primerNombre = (nombre: string) => nombre.split(" ")[0] ?? nombre

/** Una postulación Anulada, Descartada o No seleccionada ya no cuenta: se puede postular de nuevo. */
export const esVigente = (p: PostulacionVigente | null): p is PostulacionVigente =>
  p != null && !ESTADOS_FINALES.includes(p.estado)

/** Qué pantalla de W.6 toca según lo que respondió el back (Reglas 52 y 80). */
export function vistaPostulacion(p: Postulacion): VistaPostulacion {
  if (p.convocatoria?.forma === "ORIGEN") return p.postulacion ? "vigente" : "origen"
  if (esVigente(p.postulacion)) {
    return p.postulacion.resultadoPublicado && p.postulacion.estado === "REGISTRADO"
      ? "resultados"
      : "vigente"
  }
  if (p.puedePostular && p.opciones) return "formulario"
  return p.convocatoria ? "sin-postulacion" : "sin-convocatoria"
}

export const esSoloLectura = (p: Postulacion) => p.convocatoria?.forma === "ORIGEN"

export const tituloPostulacion = (vista: VistaPostulacion, anio: number) =>
  vista === "resultados"
    ? `Resultados de la postulación ${anio}`
    : `Postulación a especialidades ${anio}`

export const etiquetaEstado = (estado: EstadoPostulacion) => ETIQUETA_ESTADO[estado]
export const colorEstado = (estado: EstadoPostulacion) => COLOR_ESTADO[estado]

/** Texto del estado en la fila de la opción: antes de publicar, Inscrito se ve como «Pendiente». */
export const etiquetaEstadoOpcion = (estado: EstadoPostulacion) =>
  estado === "INSCRITO" ? "Pendiente" : ETIQUETA_ESTADO[estado]

export const colorEstadoOpcion = (estado: EstadoPostulacion): ColorChip =>
  estado === "INSCRITO" ? "warning" : COLOR_ESTADO[estado]

export const posicionEnLista = (p: PostulacionVigente) =>
  p.estado === "EN_LISTA_ESPERA" && p.posicion != null ? `Posición ${p.posicion}` : ""

/** «Postulación 0047 · Décimo · Mañana · Registrada por el estudiante el 03/02/2027». */
export function resumenPostulacion(
  p: Postulacion,
  v: PostulacionVigente,
  { conGrupo = false, conRegistro = false } = {},
) {
  return [
    `Postulación ${v.numero}`,
    p.grado,
    conGrupo ? p.grupo : "",
    p.jornada,
    conRegistro ? `Registrada por ${REGISTRADA_POR[v.registradaPor]} el ${fechaCorta(v.registro)}` : "",
  ]
    .filter(Boolean)
    .join(" · ")
}

/** «IE Central · Décimo · 10°B · Mañana»: el estudiante antes de postularse. */
export const resumenEstudiante = (p: Postulacion) =>
  [p.establecimiento, p.grado, p.grupo, p.jornada].filter(Boolean).join(" · ")

export function textoResultado(estudiante: string, v: PostulacionVigente) {
  const o = v.opcion
  return `${primerNombre(estudiante)} tiene cupo en ${o.especialidad} (${o.receptor}, jornada ${o.jornada.toLowerCase()}). ${o.receptor} hará la matrícula complementaria hasta el ${fechaCorta(v.limiteMatricula)}.`
}

export const textoColegioPostula = (p: Postulacion) =>
  `Tu establecimiento educativo (${p.establecimiento}) hace la postulación a especialidades.`

export const textoAyudaPostular = (cierre: string, publicacion: string | null) =>
  publicacion
    ? `Puedes postularte hasta el ${fechaCorta(cierre)}. Los resultados se publican el ${fechaCorta(publicacion)}.`
    : `Puedes postularte hasta el ${fechaCorta(cierre)}.`

export const textoAyudaCambiar = (cierre: string) =>
  `Puede cambiar el cupo hasta el ${fechaCorta(cierre)}.`

/** Pie de la vista de solo lectura (W.6.EST.1a y 1b); vacío si no hay nada que avisar. */
export function pieOrigen(p: Postulacion, v: PostulacionVigente) {
  if (v.estado === "REGISTRADO" && v.limiteMatricula) {
    return {
      tono: "success" as const,
      texto: `Debes presentarte en ${v.opcion.receptor} antes del ${fechaCorta(v.limiteMatricula)} para completar la matrícula.`,
    }
  }
  if (v.estado === "EN_LISTA_ESPERA" && p.convocatoria) {
    return {
      tono: "warning" as const,
      texto: `Si se libera un cupo, tu establecimiento educativo te avisará. Podrá cambiarte de especialidad hasta el cierre de la postulación (${fechaCorta(p.convocatoria.cierre)}).`,
    }
  }
  return null
}

/** Sin postulación vigente y sin formulario: lo que dice la pantalla según la convocatoria. */
export function textoSinPostulacion(p: Postulacion) {
  const c = p.convocatoria
  if (!c) return "No hay una convocatoria de especialidades abierta para su estudiante."
  if (c.estado === "PROGRAMADA")
    return `La convocatoria de especialidades de ${c.receptor} abre el ${fechaCorta(c.inicio)}.`
  if (c.estado === "EN_POSTULACION")
    return "No hay cupos de especialidades disponibles para su estudiante en este momento."
  return `La postulación a especialidades cerró el ${fechaCorta(c.cierre)} y su estudiante no tiene una postulación vigente.`
}
