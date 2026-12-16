import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import type { TeachingLevel } from "@/features/establishment/academic-period/api/types/rating-scales"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"
import { proveedorMeta } from "@/lib/offline/query-meta"

interface TeachingLevelRow {
  id: number
  codigo: string
  nombre: string
  // Nombres de los grados del nivel, si el back los trae.
  grados?: string[] | null
}
interface TeachingLevelsResponse {
  rows: TeachingLevelRow[]
}

// `GET /eval-col/niveles-ensenanza`: espejo de la lista NIVEL_ENSENANZA, ya en el ORDEN de la lista.
export async function fetchTeachingLevels(): Promise<TeachingLevel[]> {
  const raw: TeachingLevelsResponse = await api.get("/eval-col/niveles-ensenanza")
  return (raw.rows ?? []).map((row) => ({ id: row.id, nombre: row.nombre, grados: row.grados ?? undefined }))
}

export function useTeachingLevelsQuery() {
  return useQuery({
    meta: proveedorMeta(),
    queryKey: academicPeriodKeys.teachingLevels(),
    queryFn: fetchTeachingLevels,
    staleTime: Infinity,
  })
}
