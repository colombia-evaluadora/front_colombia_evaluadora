import { z } from "zod"

import { chatSearchSchema } from "@/features/comunicaciones/chat/api/schema"

const id = z.coerce.number().int().positive().optional().catch(undefined)

export const portalComunicadosSearchSchema = z.object({
  pestana: z.enum(["RECIBIDOS", "ANTERIORES"]).optional().catch(undefined),
  comunicado: id,
  page: z.coerce.number().int().min(0).catch(0).default(0),
  pageSize: z.coerce.number().int().positive().catch(10).default(10),
  sortBy: z.enum(["fecha", "titulo", "publicadoPor"]).optional().catch(undefined),
  sortDir: z.enum(["asc", "desc"]).optional().catch(undefined),
})

export type PortalComunicadosSearch = z.infer<typeof portalComunicadosSearchSchema>

/** Mensajes del portal: la misma URL que la mensajería interna, con `conversacion` en lugar de `canal`. */
export const portalMensajesSearchSchema = chatSearchSchema
  .omit({ canal: true, vista: true, invitacion: true, accion: true, colevabot: true, moderacion: true, reporte: true })
  .extend({ conversacion: id })

export type PortalMensajesSearch = z.infer<typeof portalMensajesSearchSchema>

export const portalMisProcesosSearchSchema = z.object({
  vista: z.enum(["elecciones", "reclamaciones"]).optional().catch(undefined),
  /** Proceso (deep link de la campana): se resalta su tarjeta. */
  proceso: id,
  /** Elección: la que abren Postularme, Subsanar, Votar y el detalle de «Mis elecciones habilitadas». */
  eleccion: id,
  accion: z.enum(["postular", "subsanar", "votar"]).optional().catch(undefined),
})

export type PortalMisProcesosSearch = z.infer<typeof portalMisProcesosSearchSchema>
