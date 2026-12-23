import { useMutation, useQueryClient } from "@tanstack/react-query"

import { pedirAmpliacionCupo } from "@/lib/cupo-licencia"
import type { MutationConfig } from "@/lib/react-query"

import { licenciaKeys } from "@/features/administration/licencia/api/query-keys"

export interface SolicitarAmpliacionVariables {
  cupoAdicional: number
  motivo: string
}

// Va al Servicio de Licencias en el momento: sin conexión no se encola.
async function solicitarAmpliacion(v: SolicitarAmpliacionVariables) {
  return pedirAmpliacionCupo(v.cupoAdicional, v.motivo)
}

export function useSolicitarAmpliacion({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof solicitarAmpliacion> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: solicitarAmpliacion,
    ...rest,
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: licenciaKeys.all })
      onSuccess?.(...args)
    },
  })
}
