import type { EstadoInscripcionPublica, InscripcionConsulta } from "@/features/publico/consultar/datos-demo"

type ColorBadge = "success" | "orange" | "info" | "muted" | "destructive" | "neutral"

export const ESTADO_INSCRIPCION: Record<EstadoInscripcionPublica, { label: string; color: ColorBadge }> = {
  INSCRITA: { label: "Inscrita", color: "orange" },
  EN_LISTA_ESPERA: { label: "En lista de espera", color: "orange" },
  POR_ELEGIR: { label: "Por elegir", color: "orange" },
  UBICACION_PROPUESTA: { label: "Ubicación propuesta", color: "orange" },
  UBICADO: { label: "Ubicado", color: "success" },
  ADMITIDA: { label: "Admitida", color: "success" },
  SIN_CUPO: { label: "Sin cupo", color: "muted" },
  EN_REDISTRIBUCION: { label: "En redistribución", color: "orange" },
  ANULADA: { label: "Anulada", color: "muted" },
}

const ESTADO_Y_ELECCION = "Estado de cada opción y elección del cupo."

const SUBTITULO_ESTADO: Record<EstadoInscripcionPublica, string> = {
  INSCRITA: ESTADO_Y_ELECCION,
  EN_LISTA_ESPERA: ESTADO_Y_ELECCION,
  POR_ELEGIR: ESTADO_Y_ELECCION,
  UBICACION_PROPUESTA: "Confirme o rechace la ubicación propuesta.",
  UBICADO: ESTADO_Y_ELECCION,
  ADMITIDA: ESTADO_Y_ELECCION,
  SIN_CUPO: ESTADO_Y_ELECCION,
  EN_REDISTRIBUCION: ESTADO_Y_ELECCION,
  ANULADA: ESTADO_Y_ELECCION,
}

/** Subtítulo de la franja según lo que la familia tiene que hacer. */
export const subtituloDe = (i: Pick<InscripcionConsulta, "estado" | "ubicacionPorAcusar">) =>
  i.estado === "UBICADO" && i.ubicacionPorAcusar
    ? "Ubicación directa: confirme que recibió la notificación."
    : SUBTITULO_ESTADO[i.estado]

/** Aviso de autorización pendiente del sitio público (U.2.CON.1b, U.3.EST.1b). */
export const TEXTO_AUTORIZACION_PENDIENTE =
  "Sin ella, el establecimiento solo ve lo no sensible (número, grado y opciones) y no puede consultar los datos del aspirante ni de su acudiente. La inscripción sigue su curso, pero conviene autorizarla cuanto antes."
