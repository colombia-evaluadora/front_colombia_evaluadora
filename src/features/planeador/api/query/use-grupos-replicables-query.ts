import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { planeadorKeys } from "@/features/planeador/api/query-keys"

interface GrupoReplicableRow {
  pk_tgrupo: number
  grupo: string
  estudiantes: number | null
}

export interface GrupoReplicable {
  id: number
  grupo: string
  estudiantes: number
}

export async function fetchGruposReplicables(actividadId: number): Promise<GrupoReplicable[]> {
  const rows = await evalCol.getRows<GrupoReplicableRow>(
    `/planeador/actividades/${actividadId}/grupos-replicables`,
  )
  return rows.map((row) => ({ id: row.pk_tgrupo, grupo: row.grupo, estudiantes: Number(row.estudiantes ?? 0) }))
}

/** Grupos del mismo grado, con la asignatura en su carga, que aún no tienen la actividad. */
export function useGruposReplicablesQuery(actividadId: number | undefined) {
  return useQuery({
    queryKey: planeadorKeys.actividades.gruposReplicables(actividadId ?? "none"),
    queryFn: () => fetchGruposReplicables(actividadId!),
    enabled: actividadId != null,
    staleTime: 0,
  })
}
