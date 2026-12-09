import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidarRegistroResultados } from "@/features/planeador/api/mutations/invalidar-registro-resultados"
import type { EnviarAprobacionResult } from "@/features/planeador/api/types/registro-resultados"

interface EnviarAprobacionRow {
  resultado: { enviadas: number }
}

/** `POST .../actividades/:ID/recuperacion/enviar-aprobacion`. 400 (22023): «No hay notas sin enviar.» */
async function enviarRecuperacionAprobacion(actividadId: number): Promise<EnviarAprobacionResult> {
  const [row] = await evalCol.postRows<EnviarAprobacionRow>(
    `/planeador/actividades/${actividadId}/recuperacion/enviar-aprobacion`,
    {},
  )
  return { enviadas: row?.resultado.enviadas ?? 0 }
}

interface UseEnviarRecuperacionAprobacionOptions {
  mutationConfig?: MutationConfig<typeof enviarRecuperacionAprobacion>
}

export function useEnviarRecuperacionAprobacionMutation({
  mutationConfig,
}: UseEnviarRecuperacionAprobacionOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: enviarRecuperacionAprobacion,
    onSuccess: (result, actividadId, ...rest) => {
      invalidarRegistroResultados(queryClient, actividadId)
      onSuccess?.(result, actividadId, ...rest)
    },
    ...restConfig,
  })
}
