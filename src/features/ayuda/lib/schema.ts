import { z } from "zod"

/** `?q=`: la búsqueda del centro de ayuda (S.8.AYU.1b). */
export const ayudaSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
})
