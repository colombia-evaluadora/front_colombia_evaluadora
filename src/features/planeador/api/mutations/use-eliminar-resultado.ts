import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidarRegistroResultados } from "@/features/planeador/api/mutations/invalidar-registro-resultados"
import type { EliminarResultadoResult } from "@/features/planeador/api/types/registro-resultados"

export interface EliminarResultadoInput {
  actividadId: number
  /** `PK_TACTIVIDAD_ESTUDIANTE`. */
  pkTactividadEstudiante: number
  /** Obligatorio (10-500) cuando el periodo no es calificable: 22023 si falta. */
  motivo?: string
}

interface EliminarResultadoRow {
  resultado: { eliminado: boolean; pendiente_aprobacion: boolean; pk_solicitud: number | null }
}

/** `PATCH .../estudiantes/:ID/resultado/eliminar`. 409 (23503): origen de un Refuerzo vigente. */
async function eliminarResultado(input: EliminarResultadoInput): Promise<EliminarResultadoResult> {
  const { resultado } = await evalCol.patchRow<EliminarResultadoRow>(
    `/planeador/actividades/estudiantes/${input.pkTactividadEstudiante}/resultado/eliminar`,
    input.motivo ? { MOTIVO: input.motivo } : {},
  )
  return {
    eliminado: resultado.eliminado,
    pendienteAprobacion: resultado.pendiente_aprobacion,
    pkSolicitud: resultado.pk_solicitud ?? null,
  }
}

interface UseEliminarResultadoOptions {
  mutationConfig?: MutationConfig<typeof eliminarResultado>
}

export function useEliminarResultadoMutation({ mutationConfig }: UseEliminarResultadoOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: eliminarResultado,
    onSuccess: (result, variables, ...rest) => {
      invalidarRegistroResultados(queryClient, variables.actividadId)
      queryClient.invalidateQueries({ queryKey: ["informes"] })
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}
