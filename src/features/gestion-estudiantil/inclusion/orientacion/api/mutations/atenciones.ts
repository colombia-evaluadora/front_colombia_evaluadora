import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"

import { api } from "@/lib/api-client"
import { evalCol } from "@/lib/eval-col-client"
import { altaNueva, encolable, subirArchivos } from "@/lib/offline/outbox/encolable"
import { useAvisarSiEncolado } from "@/lib/offline/outbox/use-avisar-si-encolado"

import { subirSoportePiar } from "@/features/gestion-estudiantil/inclusion/piar/api/mutations/piar"
import { orientacionKeys } from "@/features/gestion-estudiantil/inclusion/orientacion/api/query-keys"

const BASE = "/gestion-estudiantil/orientacion/atenciones"
const REMISIONES = "/eval-col/gestion-estudiantil/orientacion/remisiones"
const RUTA = "/app/gestion-estudiantil/inclusion-orientacion"

// Fase 2 offline: toda escritura de Orientación se encola sin red y se envía sola al reconectar.
const comun = { invalidates: () => [orientacionKeys.all] }
const describir = (titulo: string) => () => ({ titulo, detalle: "", ruta: RUTA })

const guardarAtencion = encolable({
  ...comun,
  kind: "orientacion.guardarAtencion",
  entityKey: (p: { id?: number; body: unknown }) => (p.id ? `orientacion-atencion:${p.id}` : altaNueva("orientacion-atencion", p)),
  coalesce: (prev, next) => (prev.id && prev.id === next.id ? next : null),
  describe: (p) => describir(p.id ? "Modificar atención" : "Nueva atención")(),
  send: ({ id, body }: { id?: number; body: unknown }, req?: AxiosRequestConfig) =>
    id ? evalCol.putRow<{ id: number }>(`${BASE}/${id}`, body, req) : evalCol.postRow<{ id: number }>(BASE, body, req),
})

const remisionExterna = encolable({
  ...comun,
  kind: "orientacion.remisionExterna",
  entityKey: (p: { atencionId: number; body: unknown }) => `orientacion-atencion:${p.atencionId}`,
  describe: describir("Remisión externa"),
  // Los soportes (SOPORTES) viajan como archivo y se suben aquí, antes de registrar la remisión.
  send: async ({ atencionId, body }: { atencionId: number; body: unknown }, req?: AxiosRequestConfig) =>
    api.post(`/eval-col${BASE}/${atencionId}/remisiones-externas`, await subirArchivos(body, subirSoportePiar), req),
})

const marcarPresuncionBap = encolable({
  ...comun,
  kind: "orientacion.marcarPresuncionBap",
  entityKey: (p: { id: number; motivo: string }) => `orientacion-atencion:${p.id}`,
  describe: describir("Marcar presunción de BAP"),
  send: ({ id, motivo }: { id: number; motivo: string }, req?: AxiosRequestConfig) =>
    evalCol.postRow<{ id?: number; mensaje?: string; datos?: { id: number; mensaje: string } }>(
      `${BASE}/${id}/presuncion-bap`,
      { MOTIVO: motivo },
      req,
    ),
})

const anularAtencion = encolable({
  ...comun,
  kind: "orientacion.anularAtencion",
  entityKey: (p: { id: number; motivo: string }) => `orientacion-atencion:${p.id}`,
  describe: describir("Anular atención"),
  send: ({ id, motivo }: { id: number; motivo: string }, req?: AxiosRequestConfig) =>
    api.post(`/eval-col${BASE}/${id}/anular`, { MOTIVO: motivo }, req),
})

const anularRemision = encolable({
  ...comun,
  kind: "orientacion.anularRemision",
  entityKey: (p: { id: number; motivo: string }) => `orientacion-remision:${p.id}`,
  describe: describir("Anular remisión"),
  send: ({ id, motivo }: { id: number; motivo: string }, req?: AxiosRequestConfig) =>
    api.post(`${REMISIONES}/${id}/anular`, { MOTIVO: motivo }, req),
})

const crearRemision = encolable({
  ...comun,
  kind: "orientacion.crearRemision",
  entityKey: (body: unknown) => altaNueva("orientacion-remision", body),
  describe: describir("Nueva remisión a orientación"),
  send: (body: unknown, req?: AxiosRequestConfig) => api.post(REMISIONES, body, req),
})

const corregirRemision = encolable({
  ...comun,
  kind: "orientacion.corregirRemision",
  entityKey: (p: { id: number; body: unknown }) => `orientacion-remision:${p.id}`,
  coalesce: (_prev, next) => next,
  describe: describir("Corregir remisión"),
  send: ({ id, body }: { id: number; body: unknown }, req?: AxiosRequestConfig) => api.put(`${REMISIONES}/${id}`, body, req),
})

function useEscritura<I, R>(mutationFn: (i: I) => Promise<R>) {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  return useMutation({
    mutationFn,
    networkMode: "always",
    onSuccess: (r) => {
      queryClient.invalidateQueries({ queryKey: orientacionKeys.all })
      avisarSiEncolado(r)
    },
  })
}

export const useGuardarAtencion = () => useEscritura(guardarAtencion)

export const useRemisionExterna = (atencionId: number) =>
  useEscritura((body: unknown) => remisionExterna({ atencionId, body }))

/** `POST /atenciones/:ID/presuncion-bap` (V711/V712): MOTIVO de 10 a 1000; responde `{id, mensaje}`. */
export const useMarcarPresuncionBap = () => useEscritura(marcarPresuncionBap)

export const useAnularAtencion = () => useEscritura(anularAtencion)

export const useAnularRemision = () => useEscritura(anularRemision)

export const useCrearRemision = () => useEscritura(crearRemision)

export const useCorregirRemision = () => useEscritura(corregirRemision)
