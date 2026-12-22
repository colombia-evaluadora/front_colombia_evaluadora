import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import type { MutationConfig } from "@/lib/react-query"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import {
  toCronograma,
  toCronogramaBody,
  toParametrosBody,
  toProtocoloBody,
  type CronogramaRow,
  type ProtocoloValores,
} from "@/features/evaluacion-desempeno/api/rows"
import type { Cronograma, Parametros } from "@/features/evaluacion-desempeno/api/types"

// --- Protocolos ---------------------------------------------------------------------------------------------

/**
 * Guarda un protocolo: crea (`id` null), edita uno que no se ha usado o, si `versionDe` trae el id de uno usado,
 * crea su versión nueva (Regla 6: un protocolo usado no se edita).
 */
export const guardarProtocolo = ({ id, versionDe, valores }: { id: number | null; versionDe: number | null; valores: ProtocoloValores }) => {
  const body = toProtocoloBody(valores)
  if (versionDe != null) return evalCol.postRow<{ id: number }>(`${BASE_DESEMPENO}/protocolos/${versionDe}/version`, body)
  if (id != null) return evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/protocolos/${id}`, body)
  return evalCol.postRow<{ id: number }>(`${BASE_DESEMPENO}/protocolos`, body)
}

export function useGuardarProtocolo({ mutationConfig }: { mutationConfig?: MutationConfig<typeof guardarProtocolo> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: guardarProtocolo,
    ...rest,
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: desempenoKeys.protocolos.all })
      onSuccess?.(...args)
    },
  })
}

/** Activa o inactiva un protocolo (no se elimina). */
export const cambiarEstadoProtocolo = ({ id, activo }: { id: number; activo: boolean }) =>
  evalCol.patchRow<{ id: number }>(`${BASE_DESEMPENO}/protocolos/${id}/${activo ? "activar" : "inactivar"}`)

export function useCambiarEstadoProtocolo({ mutationConfig }: { mutationConfig?: MutationConfig<typeof cambiarEstadoProtocolo> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: cambiarEstadoProtocolo,
    ...rest,
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: desempenoKeys.protocolos.all })
      onSuccess?.(...args)
    },
  })
}

// --- Cronograma ---------------------------------------------------------------------------------------------

/** Guarda el borrador del cronograma; sin `id` lo crea. Devuelve el cronograma como quedó. */
export const guardarCronograma = (c: Cronograma) =>
  (c.id == null
    ? evalCol.postRow<CronogramaRow>(`${BASE_DESEMPENO}/cronogramas`, toCronogramaBody(c))
    : evalCol.putRow<CronogramaRow>(`${BASE_DESEMPENO}/cronogramas/${c.id}`, toCronogramaBody(c))
  ).then(toCronograma)

/**
 * Publica el cronograma (D.5.CRO.3). El back valida que los pesos de las valoraciones sumen 100, que las etapas no
 * se traslapen y, sobre uno publicado, que no cambien las etapas cerradas: los errores llegan con su mensaje.
 */
export const publicarCronograma = (c: Cronograma) =>
  guardarCronograma(c).then((guardado) =>
    evalCol.postRow<CronogramaRow>(`${BASE_DESEMPENO}/cronogramas/${guardado.id}/publicar`).then(toCronograma),
  )

function useMutacionCronograma(fn: typeof guardarCronograma, mutationConfig?: MutationConfig<typeof guardarCronograma>) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: fn,
    ...rest,
    onSuccess: (...args) => {
      const [guardado] = args
      queryClient.setQueryData(desempenoKeys.cronograma(guardado.anio, guardado.calendario), guardado)
      onSuccess?.(...args)
    },
  })
}

export const useGuardarCronograma = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof guardarCronograma> } = {}) =>
  useMutacionCronograma(guardarCronograma, mutationConfig)

export const usePublicarCronograma = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof publicarCronograma> } = {}) =>
  useMutacionCronograma(publicarCronograma, mutationConfig)

// --- Parámetros ---------------------------------------------------------------------------------------------

export const guardarParametros = (p: Parametros) => evalCol.put(`${BASE_DESEMPENO}/parametros`, toParametrosBody(p))

export function useGuardarParametros({ mutationConfig }: { mutationConfig?: MutationConfig<typeof guardarParametros> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: guardarParametros,
    ...rest,
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey: desempenoKeys.parametros })
      onSuccess?.(...args)
    },
  })
}
