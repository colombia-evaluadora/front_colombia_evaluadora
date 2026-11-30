import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"

import { evalCol } from "@/lib/eval-col-client"
import { encolable } from "@/lib/offline/outbox/encolable"
import { useAvisarSiEncolado } from "@/lib/offline/outbox/use-avisar-si-encolado"

import { actividadesKeys } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/query-keys"
import { configuracionKeys } from "@/features/gestion-estudiantil/configuracion/api/query-keys"

const RUTA = "/app/gestion-estudiantil/configuracion"

// Fase 2 offline: PUT de "dejar en este valor"; sin red se encolan y vale el último guardado.
const guardarCausasReservadas = encolable({
  kind: "configuracion.causasReservadas",
  entityKey: (i: { establecimiento: number; causas: string[] }) => `configuracion-causas:${i.establecimiento}`,
  coalesce: (_prev, next) => next,
  describe: () => ({ titulo: "Causas reservadas de inasistencia", detalle: "", ruta: RUTA }),
  invalidates: () => [configuracionKeys.all],
  send: (i: { establecimiento: number; causas: string[] }, req?: AxiosRequestConfig) =>
    evalCol.putRow(
      "/gestion-estudiantil/prevencion/parametros/causas-reservadas",
      { ESTABLECIMIENTO: i.establecimiento, CAUSAS: i.causas },
      req,
    ),
})

type ServicioSocialInput = { establecimiento: number; horas: number; grados: number[]; anticipacion: number }

const guardarServicioSocial = encolable({
  kind: "configuracion.servicioSocial",
  entityKey: (i: ServicioSocialInput) => `configuracion-servicio-social:${i.establecimiento}`,
  coalesce: (_prev, next) => next,
  describe: () => ({ titulo: "Parámetros de servicio social", detalle: "", ruta: RUTA }),
  invalidates: () => [configuracionKeys.all, actividadesKeys.servicioSocial.parametros],
  send: (i: ServicioSocialInput, req?: AxiosRequestConfig) =>
    evalCol.putRow(
      "/gestion-estudiantil/servicio-social/parametros",
      { ESTABLECIMIENTO: i.establecimiento, HORAS_REQUERIDAS: i.horas, GRADOS: i.grados, ANTICIPACION_MESES: i.anticipacion },
      req,
    ),
})

/** `PUT /prevencion/parametros/causas-reservadas`: las que se agregan a las cuatro fijas (VALOR de CAUSA_INASISTENCIA). */
export function useGuardarCausasReservadas() {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  return useMutation({
    mutationFn: guardarCausasReservadas,
    networkMode: "always",
    onSuccess: (r) => {
      queryClient.invalidateQueries({ queryKey: configuracionKeys.all })
      avisarSiEncolado(r)
    },
  })
}

/** `PUT /servicio-social/parametros`: horas 1-500, grados (pk de GRADOS, al menos uno) y anticipación 1-6 meses. */
export function useGuardarServicioSocial() {
  const queryClient = useQueryClient()
  const avisarSiEncolado = useAvisarSiEncolado()
  return useMutation({
    mutationFn: guardarServicioSocial,
    networkMode: "always",
    onSuccess: (r) => {
      queryClient.invalidateQueries({ queryKey: configuracionKeys.all })
      queryClient.invalidateQueries({ queryKey: actividadesKeys.servicioSocial.parametros })
      avisarSiEncolado(r)
    },
  })
}
