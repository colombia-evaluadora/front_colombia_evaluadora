import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useAvisarSiEncolado } from "@/lib/offline/outbox/use-avisar-si-encolado"

import type { MutationConfig } from "@/lib/react-query"

import { invalidarModulos } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

/** Toda escritura invalida la raíz del módulo: tablero, listado, historial y plan cambian juntos. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function usePrevencionMutation<F extends (input: any) => Promise<any>>(fn: F, mutationConfig?: MutationConfig<F>) {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: fn,
    networkMode: "always",
    ...rest,
    onSuccess: (...args) => {
      invalidarModulos(queryClient, "prevencion")
      onSuccess?.(...args)
      avisarSiEncolado(args[0])
    },
  })
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type MutationCfg<F extends (...args: any) => Promise<any>> = { mutationConfig?: MutationConfig<F> }
