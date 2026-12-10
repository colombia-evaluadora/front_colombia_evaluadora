import { takeServerMessage } from "@/lib/server-message"

type Notificar = (mensaje: string, opciones?: { variant?: "success" }) => void

/** El helper común prefiere la etiqueta de auditoría del servidor («Cuestionario en línea: publicar resultados»); se consume antes para que gane el texto de lo ocurrido. */
export function avisarCuestionario(notify: Notificar, mensaje: string) {
  takeServerMessage()
  notify(mensaje, { variant: "success" })
}
