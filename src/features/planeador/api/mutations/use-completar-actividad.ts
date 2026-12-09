import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidarRegistroResultados } from "@/features/planeador/api/mutations/invalidar-registro-resultados"
import type { CompletarActividadResult } from "@/features/planeador/api/types/registro-resultados"

interface CompletarActividadRow {
  resultado: { completada: boolean; fecha_calificado: string | null }
}

/** `POST .../actividades/:ID/completar`. 400 (22023): «[N] estudiantes sin registro». */
async function completarActividad(actividadId: number): Promise<CompletarActividadResult> {
  const [row] = await evalCol.postRows<CompletarActividadRow>(`/planeador/actividades/${actividadId}/completar`, {})
  return {
    completada: row?.resultado.completada ?? false,
    fechaCalificado: row?.resultado.fecha_calificado ?? null,
  }
}

interface UseCompletarActividadOptions {
  mutationConfig?: MutationConfig<typeof completarActividad>
}

export function useCompletarActividadMutation({ mutationConfig }: UseCompletarActividadOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: completarActividad,
    onSuccess: (result, actividadId, ...rest) => {
      invalidarRegistroResultados(queryClient, actividadId)
      onSuccess?.(result, actividadId, ...rest)
    },
    ...restConfig,
  })
}
