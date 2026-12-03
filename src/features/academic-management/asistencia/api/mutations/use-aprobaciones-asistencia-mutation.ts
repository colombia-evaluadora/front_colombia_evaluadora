import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"

import { invalidarPlaneadorPorAsistencia } from "@/features/planeador/api/query/invalidar-por-asistencia"
import { asistenciaKeys } from "@/features/academic-management/asistencia/api/query-keys"

type Decision = "aprobar" | "rechazar"

interface DecidirInput {
  decision: Decision
  ids: number[]
  /** Obligatorio al rechazar, opcional al aprobar (≤1000). */
  motivo: string
}

interface ResultadoMasivo {
  resueltas: number[]
  fallidas: { id: number; codigo: string; error: string }[]
}

type RespuestaMasivo = { rows: { resultado: ResultadoMasivo }[] } | { resultado: ResultadoMasivo }[] | { resultado: ResultadoMasivo }

function leerResultado(raw: RespuestaMasivo): ResultadoMasivo {
  const fila = Array.isArray(raw) ? raw[0] : "rows" in raw ? raw.rows[0] : raw
  return fila?.resultado ?? { resueltas: [], fallidas: [] }
}

/** Regla 75: una llamada por lote; el backend devuelve las fallidas con su motivo. */
async function decidir({ decision, ids, motivo }: DecidirInput, req?: AxiosRequestConfig): Promise<{ fallidas: number }> {
  const raw = await api.post<RespuestaMasivo>(`/eval-col/aprobaciones/${decision}-masivo`, {
    IDS: ids,
    ...(motivo.trim() ? { MOTIVO: motivo.trim() } : {}),
  }, req)
  const { resueltas, fallidas } = leerResultado(raw)
  if (resueltas.length === 0 && fallidas.length > 0) throw new Error(fallidas[0].error)
  return { fallidas: fallidas.length }
}

export function useAprobacionesAsistenciaMutation({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof decidirCola> } = {}) {
  const queryClient = useQueryClient()
  const { onSettled, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: decidirCola,
    ...rest,
    // También cuando algunas fallaron: las que pasaron ya cambiaron.
    onSettled: (...args) => {
      queryClient.invalidateQueries({ queryKey: asistenciaKeys.all })
      if (args[2].decision === "aprobar") invalidarPlaneadorPorAsistencia(queryClient)
      onSettled?.(...args)
    },
  })
}


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const decidirCola = encolable({
  kind: "asistencia.decidir",
  entityKey: porId("asistencia"),
  describe: () => ({ titulo: "Decidir", detalle: "", ruta: "/app" }),
  invalidates: () => [asistenciaKeys.all],
  send: decidir,
})
