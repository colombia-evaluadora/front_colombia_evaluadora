import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidarSeguimientoAdaptaciones } from "@/features/planeador/api/mutations/invalidar-seguimiento-adaptaciones"

export interface RegistrarAplicacionInput {
  actividadId: number
  /** `PK_TACTIVIDAD_ADAPTACION_ESTUDIANTE`. */
  pkAdaptacionEstudiante: number
  /** `pk_lista_valor` de `APLICACION_ADAPTACION`. */
  aplicacion: number
  /** `yyyy-MM-dd`, no posterior a hoy. */
  fecha: string
  /** 10-2000 caracteres. */
  resultado: string
  /** Ids de `GET .../evidencias`; vacío = sin referencias. */
  evidencias: string[]
}

/** `PUT /planeador/actividades/adaptaciones-estudiante/:ID/aplicacion`. 22023: validación; 42501: sin permiso. */
async function registrarAplicacion(input: RegistrarAplicacionInput): Promise<void> {
  await evalCol.put(`/planeador/actividades/adaptaciones-estudiante/${input.pkAdaptacionEstudiante}/aplicacion`, {
    APLICACION: input.aplicacion,
    FECHA: input.fecha,
    RESULTADO: input.resultado.trim(),
    EVIDENCIAS: input.evidencias,
  })
}

interface UseRegistrarAplicacionOptions {
  mutationConfig?: MutationConfig<typeof registrarAplicacion>
}

export function useRegistrarAplicacionMutation({ mutationConfig }: UseRegistrarAplicacionOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: registrarAplicacion,
    onSuccess: (result, variables, ...rest) => {
      invalidarSeguimientoAdaptaciones(queryClient, variables.actividadId)
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}
