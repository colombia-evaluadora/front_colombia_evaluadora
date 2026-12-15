import { z } from "zod"

export const portalAgendaSearchSchema = z.object({
  tab: z.enum(["calendario", "proximas", "resultados"]).optional().catch(undefined),
  vista: z.enum(["semana", "mes"]).optional().catch(undefined),
  fecha: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
  actividad: z
    .string()
    .regex(/^\d+$/)
    .optional()
    .catch(undefined),
})

export const portalAsistenciaSearchSchema = z.object({
  periodo: z.coerce.number().int().positive().optional().catch(undefined),
})

export const portalPerfilSearchSchema = z.object({
  periodo: z.coerce.number().int().positive().optional().catch(undefined),
})
