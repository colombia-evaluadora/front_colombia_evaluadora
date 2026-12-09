import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { inicioKeys } from "@/features/inicio/api/query-keys"
import { BASE_INICIO } from "@/features/inicio/api/query/use-inicio-query"
import type {
  CompararCon,
  CorteIndicadores,
  GuardarConfiguracionIndicador,
} from "@/features/inicio/api/types/inicio"

/**
 * Lo único que el Inicio guarda además de Personalizar (Sección 4.5): plazo y umbrales del engranaje, la base de
 * la comparación, Indicadores apagados y el Corte. Cada cambio rige para lo que se calcule después y queda en la
 * Bitácora (lo registra el back); el front recalcula las tarjetas.
 */
export const guardarConfiguracionIndicador = ({ codigo, ...input }: GuardarConfiguracionIndicador & { codigo: string }) =>
  evalCol.put(`${BASE_INICIO}/indicadores/${encodeURIComponent(codigo)}/configuracion`, {
    PLAZO: input.plazo,
    UMBRAL_MEDIO: input.umbralMedio,
    UMBRAL_ALTO: input.umbralAlto,
  })

const guardarComparacion = ({ codigo, compararCon }: { codigo: string; compararCon: CompararCon }) =>
  evalCol.put(`${BASE_INICIO}/tarjetas/${encodeURIComponent(codigo)}/comparacion`, { COMPARAR_CON: compararCon })

const guardarIndicadoresApagados = ({ horasEfectivas }: { horasEfectivas: boolean }) =>
  evalCol.put(`${BASE_INICIO}/indicadores-apagados`, { HORAS_EFECTIVAS: horasEfectivas ? "S" : "N" })

const guardarCorte = (input: CorteIndicadores) =>
  evalCol.put(`${BASE_INICIO}/corte`, { MESES_ENTRE_CORTES: input.mesesEntreCortes, DIA_CORTE: input.diaCorte })

/** Arma un hook de mutación que, al guardar, invalida `keys` y las tarjetas del Inicio. */
function crearHook<I>(mutationFn: (input: I) => Promise<void>, keys: (input: I) => readonly (readonly unknown[])[]) {
  return function useGuardar({ mutationConfig }: { mutationConfig?: MutationConfig<(input: I) => Promise<void>> } = {}) {
    const queryClient = useQueryClient()
    const { onSuccess, ...rest } = mutationConfig ?? {}
    return useMutation({
      mutationFn,
      ...rest,
      onSuccess: (...args) => {
        for (const key of keys(args[1])) queryClient.invalidateQueries({ queryKey: key })
        queryClient.invalidateQueries({ queryKey: inicioKeys.tarjetas })
        onSuccess?.(...args)
      },
    })
  }
}

export const useGuardarConfiguracionIndicador = crearHook(guardarConfiguracionIndicador, (i) => [
  inicioKeys.indicador(i.codigo),
])
export const useGuardarComparacion = crearHook(guardarComparacion, (i) => [inicioKeys.comparacion(i.codigo)])
export const useGuardarIndicadoresApagados = crearHook(guardarIndicadoresApagados, () => [inicioKeys.indicadoresApagados])
export const useGuardarCorte = crearHook(guardarCorte, () => [inicioKeys.corte])
