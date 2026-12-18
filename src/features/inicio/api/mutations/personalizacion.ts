import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { inicioKeys } from "@/features/inicio/api/query-keys"
import { BASE_INICIO, perfilBody } from "@/features/inicio/api/query/use-inicio-query"
import type { GuardarPersonalizacion } from "@/features/inicio/api/types/inicio"

/** `PUT /inicio/personalizacion`: preferencia por persona y por rol (Regla 49); sin Bitácora. */
export const guardarPersonalizacion = (input: GuardarPersonalizacion) =>
  evalCol.put(`${BASE_INICIO}/personalizacion`, {
    ...perfilBody(),
    TARJETAS: input.tarjetas.map((t) => ({ CODIGO: t.codigo, VISIBLE: t.visible ? "S" : "N", POSICION: t.posicion })),
    DESCARTADAS: input.descartadas,
  })

/** `POST /inicio/personalizacion/restablecer`: el catálogo del rol en su orden de origen, todo visible. */
export const restablecerPersonalizacion = () => evalCol.postRow(`${BASE_INICIO}/personalizacion/restablecer`, perfilBody())

/** Cambia qué tarjetas se ven y en qué orden: se invalidan las tarjetas, no solo la preferencia. */
function useInvalidarInicio() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: inicioKeys.personalizacion })
    queryClient.invalidateQueries({ queryKey: inicioKeys.tarjetas })
  }
}

export function useGuardarPersonalizacion({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof guardarPersonalizacion> } = {}) {
  const invalidar = useInvalidarInicio()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: guardarPersonalizacion,
    ...rest,
    onSuccess: (...args) => {
      invalidar()
      onSuccess?.(...args)
    },
  })
}

export function useRestablecerPersonalizacion({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof restablecerPersonalizacion> } = {}) {
  const invalidar = useInvalidarInicio()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: restablecerPersonalizacion,
    ...rest,
    onSuccess: (...args) => {
      invalidar()
      onSuccess?.(...args)
    },
  })
}
