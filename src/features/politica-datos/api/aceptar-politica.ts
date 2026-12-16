import { useMutation, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import {
  SIN_POLITICA_PENDIENTE,
  politicaDatosKeys,
} from "@/features/politica-datos/api/politica-pendiente"

export function aceptarPolitica(version: number): Promise<unknown> {
  return api.post("/eval-col/politica-datos/aceptacion", { VERSION: version })
}

export function useAceptarPolitica() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: aceptarPolitica,
    onSuccess: () => queryClient.setQueryData(politicaDatosKeys.pendiente, SIN_POLITICA_PENDIENTE),
    // Versión ya no vigente (400): se vuelve a consultar para mostrar la nueva.
    onError: () => queryClient.invalidateQueries({ queryKey: politicaDatosKeys.pendiente }),
  })
}
