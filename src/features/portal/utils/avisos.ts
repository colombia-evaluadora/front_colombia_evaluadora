import { takeServerMessage } from "@/lib/server-message"

type Notificar = (mensaje: string, opciones?: { variant?: "success" }) => void

/** El aviso común prefiere la etiqueta de auditoría del servidor (`X-Mensaje`); se descarta para mostrar el texto del portal. */
export function avisarExito(notify: Notificar, mensaje: string) {
  takeServerMessage()
  notify(mensaje, { variant: "success" })
}
