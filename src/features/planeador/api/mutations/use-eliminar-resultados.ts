import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidarRegistroResultados } from "@/features/planeador/api/mutations/invalidar-registro-resultados"
import type { EliminarResultadosResult } from "@/features/planeador/api/types/registro-resultados"

export interface EliminarResultadosInput {
  actividadId: number
  /** Obligatorio (10-500) cuando el periodo no es calificable. */
  motivo?: string
}

interface EliminarResultadosRow {
  resultado: {
    eliminados: number
    solicitudes: number
    excluidos_no_cursando: number
    excluidos_pendientes: number
  }
}

/** `PATCH .../actividades/:ID/resultados/eliminar`. 409 (23503): lista quiénes son origen de un Refuerzo vigente. */
async function eliminarResultados(input: EliminarResultadosInput): Promise<EliminarResultadosResult> {
  const { resultado } = await evalCol.patchRow<EliminarResultadosRow>(
    `/planeador/actividades/${input.actividadId}/resultados/eliminar`,
    input.motivo ? { MOTIVO: input.motivo } : {},
  )
  return {
    eliminados: resultado.eliminados ?? 0,
    solicitudes: resultado.solicitudes ?? 0,
    excluidosNoCursando: resultado.excluidos_no_cursando ?? 0,
    excluidosPendientes: resultado.excluidos_pendientes ?? 0,
  }
}

interface UseEliminarResultadosOptions {
  mutationConfig?: MutationConfig<typeof eliminarResultados>
}

export function useEliminarResultadosMutation({ mutationConfig }: UseEliminarResultadosOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: eliminarResultados,
    onSuccess: (result, variables, ...rest) => {
      invalidarRegistroResultados(queryClient, variables.actividadId)
      queryClient.invalidateQueries({ queryKey: ["informes"] })
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}
