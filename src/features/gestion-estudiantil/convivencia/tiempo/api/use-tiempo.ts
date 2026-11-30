import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { downloadReport } from "@/lib/report-client"

import type { ExportResult } from "@/features/establishment/institution/api/types/export"

import { useSedesGeQuery } from "@/features/gestion-estudiantil/commons/api/use-opciones-ge"
import { tiempoKeys } from "@/features/gestion-estudiantil/convivencia/tiempo/api/query-keys"
import type {
  AccesoTiempo,
  BalanceGrupo,
  BarraTarjeta,
  CeldaMapa,
  FiltrosTiempo,
  LlamadoRepetido,
  ParametrosTiempo,
  SemanaTiempo,
} from "@/features/gestion-estudiantil/convivencia/tiempo/api/types"

const BASE = "/gestion-estudiantil/convivencia/en-el-tiempo"

/** Establecimiento del usuario: el de su primera sede (misma regla que las capacidades de GE). */
export function useEstablecimientoTiempo(): number | null {
  const sedes = useSedesGeQuery()
  return sedes.data?.[0]?.establecimientoId ?? null
}

const nul = <T,>(v: T[]): T[] | null => (v.length ? v : null)

export function cuerpoTiempo(est: number, f: FiltrosTiempo) {
  return {
    ESTABLECIMIENTO: est,
    SEDES: nul(f.sedes),
    JORNADAS: nul(f.jornadas),
    GRUPOS: nul(f.grupos),
    ANOS: nul(f.anos),
    PERIODOS_ACADEMICOS: nul(f.periodosAcademicos),
    PERIODOS_EVALUACION: nul(f.periodosEvaluacion),
    TIPOS: nul(f.tipos),
  }
}

export function useAccesoTiempoQuery(est: number | null) {
  return useQuery({
    queryKey: tiempoKeys.acceso(est),
    queryFn: () => evalCol.getRow<AccesoTiempo>(`${BASE}/acceso?ESTABLECIMIENTO=${est}`),
    enabled: est != null,
    staleTime: 5 * 60_000,
  })
}

type Bloque = "semanas" | "llamados" | "mapa" | "balance"

/** Cada bloque se consulta solo si la versión del usuario lo ve (`enabled`): el resto devolvería 403. */
function useBloqueTiempo<T>(bloque: Bloque, est: number | null, filtros: FiltrosTiempo, enabled: boolean) {
  return useQuery({
    queryKey: tiempoKeys.bloque(bloque, est, filtros),
    queryFn: () => evalCol.postRows<T>(`${BASE}/${bloque}`, cuerpoTiempo(est as number, filtros)),
    enabled: enabled && est != null,
    placeholderData: (prev) => prev,
  })
}

export const useSemanasTiempoQuery = (est: number | null, f: FiltrosTiempo, on: boolean) =>
  useBloqueTiempo<SemanaTiempo>("semanas", est, f, on)
export const useLlamadosTiempoQuery = (est: number | null, f: FiltrosTiempo, on: boolean) =>
  useBloqueTiempo<LlamadoRepetido>("llamados", est, f, on)
export const useMapaTiempoQuery = (est: number | null, f: FiltrosTiempo, on: boolean) =>
  useBloqueTiempo<CeldaMapa>("mapa", est, f, on)
export const useBalanceTiempoQuery = (est: number | null, f: FiltrosTiempo, on: boolean) =>
  useBloqueTiempo<BalanceGrupo>("balance", est, f, on)

/** Excel de lo que se ve: lo genera el reporting-service con los mismos nombres de filtro que los POST. */
export const exportarTiempo = (est: number, f: FiltrosTiempo): Promise<ExportResult> =>
  downloadReport("convivencia-en-el-tiempo", { format: "excel", filters: cuerpoTiempo(est, f) })

export function useParametrosTiempoQuery(est: number | null, enabled: boolean) {
  return useQuery({
    queryKey: tiempoKeys.parametros(est),
    queryFn: () => evalCol.getRow<ParametrosTiempo>(`${BASE}/parametros?ESTABLECIMIENTO=${est}`),
    enabled: enabled && est != null,
  })
}

export function useGuardarParametrosTiempo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ est, llamados }: { est: number; llamados: number }) =>
      evalCol.put(`${BASE}/parametros`, { ESTABLECIMIENTO: est, LLAMADOS_REPETIDOS: llamados }),
    // El umbral cambia la lista de llamados repetidos: se refresca todo el tiempo.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tiempoKeys.all }),
  })
}

/** Tarjeta «Convivencia en el tiempo» del Inicio (pendiente de montar: el Inicio de GE no existe en el front). */
export function useTarjetaTiempoQuery(est: number | null, semanas = 8) {
  return useQuery({
    queryKey: tiempoKeys.tarjeta(est, semanas),
    queryFn: () =>
      evalCol.getRows<BarraTarjeta>(
        `/gestion-estudiantil/inicio/convivencia-en-el-tiempo?ESTABLECIMIENTO=${est}&SEMANAS=${semanas}`,
      ),
    enabled: est != null,
    staleTime: 60_000,
  })
}
