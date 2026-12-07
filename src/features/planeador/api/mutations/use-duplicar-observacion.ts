import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidarRegistroResultados } from "@/features/planeador/api/mutations/invalidar-registro-resultados"
import type { DuplicarObservacionResult } from "@/features/planeador/api/types/registro-resultados"

export interface DuplicarObservacionInput {
  actividadId: number
  /** Origen: `PK_TACTIVIDAD_ESTUDIANTE` con la observación. */
  pkTactividadEstudiante: number
  /** Destinos: `PK_TACTIVIDAD_ESTUDIANTE[]` Cursando y sin registro. */
  estudiantes: number[]
}

interface DuplicarObservacionRow {
  resultado: { copiados: number }
}

/** `POST .../estudiantes/:ID/duplicar-observacion`: copia solo el texto, no momento ni evidencias. */
async function duplicarObservacion(input: DuplicarObservacionInput): Promise<DuplicarObservacionResult> {
  const [row] = await evalCol.postRows<DuplicarObservacionRow>(
    `/planeador/actividades/estudiantes/${input.pkTactividadEstudiante}/duplicar-observacion`,
    { ESTUDIANTES: input.estudiantes },
  )
  return { copiados: row?.resultado.copiados ?? 0 }
}

interface UseDuplicarObservacionOptions {
  mutationConfig?: MutationConfig<typeof duplicarObservacion>
}

export function useDuplicarObservacionMutation({ mutationConfig }: UseDuplicarObservacionOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: duplicarObservacion,
    onSuccess: (result, variables, ...rest) => {
      invalidarRegistroResultados(queryClient, variables.actividadId)
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}
