import { z } from "zod"

import { FILTROS_INICIO_VACIOS, type FiltrosInicio } from "@/features/inicio/api/types/inicio"

const id = z.coerce.number().int().positive().optional().catch(undefined)

/**
 * Filtros del Inicio en la URL: al volver de un desglose o de una vista de origen, el Inicio conserva los mismos
 * filtros. Una URL inválida nunca tira (CLAUDE.md §4).
 */
export const inicioSearchSchema = z.object({
  establecimiento: id,
  sede: id,
  jornada: id,
  nivel: id,
  grupo: id,
  periodo: z.enum(["VIGENTE", "ACUMULADO", "PE1", "PE2", "PE3", "PE4"]).optional().catch(undefined),
})

export type InicioSearch = z.infer<typeof inicioSearchSchema>

export const filtrosDesdeSearch = (s: InicioSearch): FiltrosInicio => ({
  establecimiento: s.establecimiento ?? null,
  sede: s.sede ?? null,
  jornada: s.jornada ?? null,
  nivelEducativo: s.nivel ?? null,
  gradoGrupo: s.grupo ?? null,
  periodo: s.periodo ?? FILTROS_INICIO_VACIOS.periodo,
})

/** Solo lo que difiere del valor inicial va a la URL. */
export const searchDesdeFiltros = (f: FiltrosInicio): InicioSearch => ({
  establecimiento: f.establecimiento ?? undefined,
  sede: f.sede ?? undefined,
  jornada: f.jornada ?? undefined,
  nivel: f.nivelEducativo ?? undefined,
  grupo: f.gradoGrupo ?? undefined,
  periodo: f.periodo === FILTROS_INICIO_VACIOS.periodo ? undefined : f.periodo,
})

/**
 * Desglose (H.1.IND.*): agrupación, Mostrar y filtros múltiples en la URL, para que Volver y recargar conserven la
 * vista. Los filtros van como `{ ESTABLECIMIENTO: [1, 2] }`; una clave inválida se descarta.
 */
export const desgloseSearchSchema = z.object({
  agrupar: z
    .enum(["ESTABLECIMIENTO", "OFERENTE", "SEDE_JORNADA", "JORNADA", "NIVEL_ENSENANZA", "GRADO", "GRUPO", "PROFESIONAL", "TIPO_EVALUADO"])
    .optional()
    .catch(undefined),
  mostrar: z.enum(["RESULTADO", "EXCLUIDOS"]).optional().catch(undefined),
  filtros: z.record(z.string(), z.array(z.coerce.number().int())).optional().catch(undefined),
  q: z.string().optional().catch(undefined),
  ciclo: z.coerce.number().int().optional().catch(undefined),
  page: z.coerce.number().int().min(0).catch(0).default(0),
  pageSize: z.coerce.number().int().min(1).catch(50).default(50),
})

export type DesgloseSearch = z.infer<typeof desgloseSearchSchema>

/**
 * Estudiantes de una celda del desglose (H.1.IND.3): la fila (`clave`) y el estado del desglose de origen, para
 * volver a la misma agrupación y filtros.
 */
export const estudiantesDesgloseSearchSchema = z.object({
  clave: z.coerce.number().int().optional().catch(undefined),
  q: z.string().optional().catch(undefined),
  sede: z.coerce.number().int().optional().catch(undefined),
  grado: z.coerce.number().int().optional().catch(undefined),
  desglose: desgloseSearchSchema.partial().optional().catch(undefined),
  page: z.coerce.number().int().min(0).catch(0).default(0),
  pageSize: z.coerce.number().int().min(1).catch(50).default(50),
})
