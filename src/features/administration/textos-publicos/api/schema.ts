import { z } from "zod"

import { TEXTOS } from "@/features/administration/textos-publicos/api/types"

/** Pestaña activa del listado (Política o Ayuda pública), con la paginación de la tabla. */
export const textosPublicosSearchSchema = z.object({
  tab: z.enum(TEXTOS).optional().catch(undefined),
  page: z.coerce.number().int().nonnegative().catch(0).default(0),
  pageSize: z.coerce.number().int().positive().catch(25).default(25),
  sortBy: z.string().optional().catch(undefined),
  sortDir: z.enum(["asc", "desc"]).optional().catch(undefined),
})

/** Nueva versión: de qué versión parte el texto (por defecto, la vigente). */
export const nuevaVersionSearchSchema = z.object({
  desde: z.coerce.number().int().positive().optional().catch(undefined),
})
