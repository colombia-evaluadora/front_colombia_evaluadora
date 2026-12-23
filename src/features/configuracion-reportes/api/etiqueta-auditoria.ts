import { takeServerMessage } from "@/lib/server-message"

/**
 * El `X-Mensaje` de estas escrituras es la etiqueta de auditoría («Configuración de reportes: aviso por correo»), no un mensaje
 * para la persona: se descarta para que se vea el de la especificación.
 */
export const descartarEtiquetaDeAuditoria = () => void takeServerMessage()
