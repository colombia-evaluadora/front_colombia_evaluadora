import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidarListadosActividades } from "@/features/planeador/api/query/invalidar-listados-actividades"

interface ReplicarInput {
  actividadId: number
  gruposIds: number[]
}

interface ReplicaRow {
  pk_tactividad: number
  fk_tgrupo: number
  grupo: string
}

export interface ActividadReplicada {
  id: number
  grupoId: number
  grupo: string
}

async function replicarActividad({ actividadId, gruposIds }: ReplicarInput): Promise<ActividadReplicada[]> {
  const rows = await evalCol.postWriteRows<ReplicaRow>(`/planeador/actividades/${actividadId}/replicar`, {
    GRUPOS: gruposIds,
  })
  return rows.map((row) => ({ id: row.pk_tactividad, grupoId: row.fk_tgrupo, grupo: row.grupo }))
}

interface UseReplicarActividadOptions {
  mutationConfig?: MutationConfig<typeof replicarActividad>
}

/** `POST /planeador/actividades/:ID/replicar`: crea una actividad por grupo, sin resultados. */
export function useReplicarActividad({ mutationConfig }: UseReplicarActividadOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: replicarActividad,
    onSuccess: (data, variables, ...rest) => {
      invalidarListadosActividades(queryClient)
      onSuccess?.(data, variables, ...rest)
    },
    ...restConfig,
  })
}
