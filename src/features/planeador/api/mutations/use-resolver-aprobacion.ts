import { useMutation, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { asistenciaKeys } from "@/features/academic-management/asistencia/api/query-keys"
import { invalidarInformes } from "@/features/academic-management/reports/api/query/invalidar-informes"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import type { DecisionSolicitud } from "@/features/planeador/api/types/aprobacion"

export interface ResolverAprobacionInput {
  decision: DecisionSolicitud
  ids: number[]
  /** Obligatorio (10-500) al rechazar; sin motivo al aprobar. */
  motivo?: string
}

interface ResultadoMasivo {
  resueltas: number[]
  fallidas: { id: number; codigo: string; error: string }[]
}

type RespuestaMasivo = { rows: { resultado: ResultadoMasivo }[] } | { resultado: ResultadoMasivo }[] | { resultado: ResultadoMasivo }

export function leerResultadoMasivo(raw: RespuestaMasivo): ResultadoMasivo {
  const fila = Array.isArray(raw) ? raw[0] : "rows" in raw ? raw.rows[0] : raw
  return fila?.resultado ?? { resueltas: [], fallidas: [] }
}

/** Devuelve cuántas fallaron; si fallaron todas lanza el primer error. */
async function resolver({ decision, ids, motivo }: ResolverAprobacionInput): Promise<{ fallidas: number }> {
  const raw = await api.post<RespuestaMasivo>(`/eval-col/aprobaciones/${decision}-masivo`, {
    IDS: ids,
    ...(decision === "rechazar" && motivo?.trim() ? { MOTIVO: motivo.trim() } : {}),
  })
  const { resueltas, fallidas } = leerResultadoMasivo(raw)
  if (resueltas.length === 0 && fallidas.length > 0) throw new Error(fallidas[0].error)
  return { fallidas: fallidas.length }
}

/** Solo en línea y sin outbox: los botones se deshabilitan con `useOnlineOnly`. */
export function useResolverAprobacionMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: resolver,
    // También con fallidas parciales: las que pasaron ya cambiaron.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: planeadorKeys.all })
      queryClient.invalidateQueries({ queryKey: asistenciaKeys.aprobaciones() })
      queryClient.invalidateQueries({ queryKey: ["aprobaciones"] })
      invalidarInformes(queryClient)
    },
  })
}
