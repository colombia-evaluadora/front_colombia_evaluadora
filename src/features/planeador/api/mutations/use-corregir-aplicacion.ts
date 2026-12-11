import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidarSeguimientoAdaptaciones } from "@/features/planeador/api/mutations/invalidar-seguimiento-adaptaciones"

export interface CorregirAplicacionInput {
  actividadId: number
  /** `PK_TACTIVIDAD_ADAPTACION_ESTUDIANTE`. */
  pkAdaptacionEstudiante: number
  /** `pk_lista_valor` de `APLICACION_ADAPTACION`. */
  aplicacion: number
  /** 10-2000 caracteres. */
  resultado: string
  /** 10-1000 caracteres. */
  motivo: string
}

/** `PUT .../adaptaciones-estudiante/:ID/aplicacion/corregir`: conserva el valor anterior en el historial. */
async function corregirAplicacion(input: CorregirAplicacionInput): Promise<void> {
  await evalCol.put(
    `/planeador/actividades/adaptaciones-estudiante/${input.pkAdaptacionEstudiante}/aplicacion/corregir`,
    {
      APLICACION: input.aplicacion,
      RESULTADO: input.resultado.trim(),
      MOTIVO: input.motivo.trim(),
    },
  )
}

interface UseCorregirAplicacionOptions {
  mutationConfig?: MutationConfig<typeof corregirAplicacion>
}

export function useCorregirAplicacionMutation({ mutationConfig }: UseCorregirAplicacionOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: corregirAplicacion,
    onSuccess: (result, variables, ...rest) => {
      invalidarSeguimientoAdaptaciones(queryClient, variables.actividadId)
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}
