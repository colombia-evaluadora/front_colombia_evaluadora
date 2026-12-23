import { z } from "zod"

export const PESTANAS_ESTABLECIMIENTOS = ["orientaciones", "vinculos", "herramientas"] as const
export type PestanaEstablecimientos = (typeof PESTANAS_ESTABLECIMIENTOS)[number]

export const ESTADOS_ORIENTACION = ["ENVIADA", "ATENDIDA"] as const
export type EstadoOrientacionRecibida = (typeof ESTADOS_ORIENTACION)[number]

export interface OrientacionesFiltersFormInput {
  search: string
  estados: EstadoOrientacionRecibida[]
  temas: string[]
}

/** Estado de verificación de un vínculo de participación (informe, 2.4). */
export const ESTADOS_VINCULO = ["PENDIENTE", "VERIFICADO", "RECHAZADO"] as const
export type EstadoVinculo = (typeof ESTADOS_VINCULO)[number]

export interface VinculosFiltersFormInput {
  search: string
  /** `pk_lista_valor` de TIPO_VINCULO_PARTICIPACION, como texto (la sintaxis del buscador trabaja con strings). */
  tipos: string[]
  estados: EstadoVinculo[]
}

export const establishmentFiltersFormSchema = z.object({
  search: z.string(),
  municipalities: z.array(z.string()),
  sectors: z.array(z.string()),
  /** "si" / "no" / "" (todos): Oferente de cupo contratado. */
  oferente: z.string(),
})

export type EstablishmentFiltersFormInput = z.input<
  typeof establishmentFiltersFormSchema
>

export type EstablishmentFiltersFormValues = z.infer<
  typeof establishmentFiltersFormSchema
>

/**
 * Search params de la URL.
 * Se serializan/deserializan automáticamente por TanStack Router.
 */
export const establishmentsSearchSchema = z.object({
  page: z.coerce.number().int().nonnegative().catch(0).default(0),

  pageSize: z.coerce.number().int().positive().catch(10).default(10),

  sortBy: z.string().optional().catch(undefined),

  sortDir: z.enum(["asc", "desc"]).optional().catch(undefined),

  search: z.string().optional().catch(undefined),

  /** Códigos DANE de municipio. */
  municipalities: z.array(z.string()).optional().catch(undefined),

  /** `VALOR` de la lista SECTOR. */
  sectors: z.array(z.string()).optional().catch(undefined),

  /** Oferente de cupo contratado: "si" o "no"; sin valor = todos. */
  oferente: z.enum(["si", "no"]).optional().catch(undefined),

  /** Pestaña de la vista (informe, 2.3, 2.4 y 2.5). Sin valor = Establecimientos. */
  tab: z.enum(PESTANAS_ESTABLECIMIENTOS).optional().catch(undefined),

  /** Establecimiento elegido por el Superadministrador, que consulta Orientaciones, Vínculos y Herramientas eligiéndolo. */
  ee: z.coerce.number().int().positive().optional().catch(undefined),

  /** Vínculos: búsqueda por nombre o documento. */
  vSearch: z.string().optional().catch(undefined),

  /** Vínculos: filtro Tipo (uno), el `pk_lista_valor` de TIPO_VINCULO_PARTICIPACION. */
  vTipos: z.array(z.string()).optional().catch(undefined),

  /** Vínculos: filtro Estado (uno). */
  vEstados: z.array(z.enum(ESTADOS_VINCULO)).optional().catch(undefined),

  /** Vínculos: el abierto en Ver detalle. */
  vinculo: z.coerce.number().int().positive().optional().catch(undefined),

  /** Orientaciones: búsqueda libre en el texto y el tema. */
  oSearch: z.string().optional().catch(undefined),

  /** Orientaciones: filtro Estado (uno). */
  oEstados: z.array(z.enum(ESTADOS_ORIENTACION)).optional().catch(undefined),

  /** Orientaciones: filtro Tema (uno), el `pk_lista_valor` de TEMA_ORIENTACION_TERRITORIAL. */
  oTemas: z.array(z.string()).optional().catch(undefined),

  /** Orientaciones: la abierta en Ver detalle (el enlace del aviso la abre). */
  orientacion: z.coerce.number().int().positive().optional().catch(undefined),
})

export type EstablishmentsSearch = z.infer<
  typeof establishmentsSearchSchema
>