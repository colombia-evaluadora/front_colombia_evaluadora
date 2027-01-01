import { z } from "zod"

/**
 * El estado de la pantalla de Informes vive en la URL, no en `useState`: la
 * ruta se desmonta al ir a la planilla y al volver se perdían la cascada, las
 * pestañas abiertas y los períodos marcados. En la URL además sobrevive al
 * refresh y al botón atrás, y la pantalla se puede compartir tal como está.
 */
export const informesSearchSchema = z.object({
  sede: z.coerce.number().optional().catch(undefined),
  anio: z.coerce.number().optional().catch(undefined),
  jornada: z.coerce.number().optional().catch(undefined),
  /** Período académico (modalidad y ciclo), cuando la jornada tiene varios. */
  ciclo: z.coerce.number().optional().catch(undefined),
  /** Incluye `PERIODO_FINAL_ID` cuando está marcado el checkbox "Final":
   *  no es un período del calendario, pero se elige y viaja con los demás. */
  periodos: z.array(z.coerce.number()).optional().catch(undefined),
  /** Las pestañas de grado/grupo abiertas, en orden. */
  grupos: z.array(z.coerce.number()).optional().catch(undefined),
  tab: z.coerce.number().optional().catch(undefined),
})

export type InformesSearch = z.infer<typeof informesSearchSchema>

/** Estadística de rendimiento: filtros, forma de mostrar y toggles, todo en la URL. `agrupar` y `mostrar` llevan el
 *  `VALOR` de la lista que devuelve el backend, no su nombre. */
export const estadisticaSearchSchema = z.object({
  establecimientos: z.array(z.coerce.number()).optional().catch(undefined),
  sedes: z.array(z.coerce.number()).optional().catch(undefined),
  anio: z.coerce.number().optional().catch(undefined),
  jornadas: z.array(z.coerce.number()).optional().catch(undefined),
  academicos: z.array(z.coerce.number()).optional().catch(undefined),
  periodos: z.array(z.coerce.number()).optional().catch(undefined),
  grupos: z.array(z.coerce.number()).optional().catch(undefined),
  agrupar: z.string().optional().catch(undefined),
  mostrar: z.string().optional().catch(undefined),
  estudiantes: z.boolean().optional().catch(undefined),
  genero: z.boolean().optional().catch(undefined),
  desglosar: z.boolean().optional().catch(undefined),
  niveles: z.coerce.number().optional().catch(undefined),
  /** Matrículas cuya evolución está abierta; vacío = se ve la estadística. */
  evolucion: z.array(z.coerce.number()).optional().catch(undefined),
})

export type EstadisticaSearch = z.infer<typeof estadisticaSearchSchema>

/** La planilla recibe el mismo estado para devolverlo al volver, más el
 *  rótulo del filtro (grupo / asignatura / periodo) que muestra. */
export const planillaInformeSearchSchema = informesSearchSchema.extend({
  filtro: z.string().optional().catch(undefined),
})
