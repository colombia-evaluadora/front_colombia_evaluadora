import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { writeConfig, type WriteRequest } from "@/lib/offline/outbox/write-request"
import type { MutationConfig } from "@/lib/react-query"
import { invalidarListadosActividades } from "@/features/planeador/api/query/invalidar-listados-actividades"

interface ReplicarInput {
  actividadId: number
  gruposIds: number[]
  /** Estudiantes que quedan en las copias; sin definir, todos los de cada grupo. */
  matriculasIds?: number[]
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

export async function replicarActividad(
  { actividadId, gruposIds, matriculasIds }: ReplicarInput,
  req?: WriteRequest,
): Promise<ActividadReplicada[]> {
  const rows = await evalCol.postWriteRows<ReplicaRow>(
    `/planeador/actividades/${actividadId}/replicar`,
    { GRUPOS: gruposIds, ...(matriculasIds ? { MATRICULAS: matriculasIds } : {}) },
    writeConfig(req),
  )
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
    mutationFn: (input: ReplicarInput) => replicarActividad(input),
    onSuccess: (data, variables, ...rest) => {
      invalidarListadosActividades(queryClient)
      onSuccess?.(data, variables, ...rest)
    },
    ...restConfig,
  })
}
