import { z } from "zod"

import { range, required } from "@/lib/forms/messages"

const FECHA = /^\d{4}-\d{2}-\d{2}$/

/** Filtros y paginación del tablero en la URL; una URL inválida nunca tira. */
export const seguimientoSearchSchema = z.object({
  page: z.coerce.number().int().nonnegative().catch(0).default(0),
  pageSize: z.coerce.number().int().positive().catch(10).default(10),
  search: z.string().optional().catch(undefined),
  sede: z.coerce.number().optional().catch(undefined),
  jornada: z.coerce.number().optional().catch(undefined),
  grupo: z.coerce.number().optional().catch(undefined),
  asignatura: z.coerce.number().optional().catch(undefined),
  periodo: z.coerce.number().optional().catch(undefined),
  desde: z.string().regex(FECHA).optional().catch(undefined),
  hasta: z.string().regex(FECHA).optional().catch(undefined),
})

/** El listado manda el nombre y la sede del Responsable; sin ellos la agenda funciona, sin abrir clases. `periodo` es el filtro de la barra. */
export const seguimientoAgendaSearchSchema = z.object({
  docente: z.string().optional().catch(undefined),
  sede: z.coerce.number().optional().catch(undefined),
  periodo: z.coerce.number().optional().catch(undefined),
})

export type SeguimientoSearch =z.infer<typeof seguimientoSearchSchema>

const diasHabiles = (sujeto: string) =>
  z
    .number({ error: required(sujeto) })
    .refine((v) => !Number.isNaN(v), required(sujeto))
    .int(range(1, 10, sujeto))
    .min(1, range(1, 10, sujeto))
    .max(10, range(1, 10, sujeto))

export const parametrosEficienciaSchema = z.object({
  diasAsistencia: diasHabiles("El plazo de la asistencia"),
  diasEvaluaciones: diasHabiles("El plazo de las evaluaciones"),
})

export type ParametrosEficienciaForm = z.infer<typeof parametrosEficienciaSchema>
