import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { apiPath } from "@/lib/api-routes"
import { env } from "@/config/env"
import { unwrapRows } from "@/lib/response-envelope"

import { curricularReferenceKeys } from "@/features/academic-management/curricular-references/api/query-keys"

/** Referente activo que ya cubre un nivel (Regla 7). */
export interface ConflictoActivacion {
  referenceId: number
  referenceName: string
  levelName: string
}

interface ConflictoActivacionRow {
  pk_referente_curricular: number
  nombre: string
  nivel_educativo: string
}

export interface ConflictoActivacionParams {
  /** Referente que se activa; null al crear. */
  id: number | null
  nivelesIds: number[]
}

/** `null` si ningún referente activo cubre los niveles pedidos. */
export async function fetchConflictoActivacion(params: ConflictoActivacionParams): Promise<ConflictoActivacion | null> {
  // El backend de mocks no modela la Regla 7.
  if (env.ENABLE_API_MOCKING) return null

  const url = apiPath(
    "/academic-management/curricular-references/conflicto-activacion",
    "/referentes-curriculares/conflicto-activacion",
  )
  const raw = await api.query(url, { ID: params.id, NIVELES_IDS: params.nivelesIds })
  const [row] = unwrapRows<ConflictoActivacionRow>(raw as ConflictoActivacionRow[] | { rows: ConflictoActivacionRow[] })
  if (!row) return null
  return { referenceId: row.pk_referente_curricular, referenceName: row.nombre, levelName: row.nivel_educativo }
}

export function useConflictoActivacionQuery(params: ConflictoActivacionParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: curricularReferenceKeys.conflictoActivacion(params.id, params.nivelesIds),
    queryFn: () => fetchConflictoActivacion(params),
    enabled: (options.enabled ?? true) && params.nivelesIds.length > 0,
    // Depende del estado de otros referentes: nunca se reutiliza una respuesta vieja.
    staleTime: 0,
    gcTime: 0,
  })
}
