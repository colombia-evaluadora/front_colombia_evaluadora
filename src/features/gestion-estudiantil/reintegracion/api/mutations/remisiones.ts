import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

import { BASE_REINTEGRACION } from "@/features/gestion-estudiantil/reintegracion/api/query/use-casos-query"
import { BASE_COMUN } from "@/features/gestion-estudiantil/reintegracion/api/query/use-remisiones-query"
import {
  useReintegracionMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/reintegracion/api/mutations/use-reintegracion-mutation"
import type {
  GestionRemisionInput,
  RecordatoriosRemisionInput,
  RegistrarRemisionInput,
  ResponderRemisionInput,
  ResultadoEscritura,
} from "@/features/gestion-estudiantil/reintegracion/api/types"

const remisionUrl = (id: number, accion: string) => `${BASE_COMUN}/remisiones-externas/${id}${accion}`

/** `POST /casos/:ID/remisiones`: motivo de 10 a 2000; el ajuste de plazo pide `MOTIVO_AJUSTE`. */
const registrarRemision = ({ id, ...body }: RegistrarRemisionInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_REINTEGRACION}/casos/${id}/remisiones`, body, req)

export const useRegistrarRemision = ({ mutationConfig }: MutationCfg<typeof registrarRemisionCola> = {}) =>
  useReintegracionMutation(registrarRemisionCola, mutationConfig)

/** `POST /remisiones-externas/:ID/respuesta` (común, V669). */
const responderRemision = ({ id, ...body }: ResponderRemisionInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(remisionUrl(id, "/respuesta"), body, req)

export const useResponderRemision = ({ mutationConfig }: MutationCfg<typeof responderRemisionCola> = {}) =>
  useReintegracionMutation(responderRemisionCola, mutationConfig)

/** `POST /remisiones-externas/:ID/gestiones` (común, V669): `NUEVA_FECHA` y `MOTIVO_AJUSTE` van juntos o ninguno. */
const registrarGestion = ({ id, ...body }: GestionRemisionInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(remisionUrl(id, "/gestiones"), body, req)

export const useRegistrarGestion = ({ mutationConfig }: MutationCfg<typeof registrarGestionCola> = {}) =>
  useReintegracionMutation(registrarGestionCola, mutationConfig)

/** `PUT /remisiones-externas/:ID/recordatorios` (común, V669): sin fechas quita todos; responde cuántos quedan. */
const cambiarRecordatorios = ({ id, FECHAS }: RecordatoriosRemisionInput, req?: AxiosRequestConfig) =>
  evalCol.putRow<{ recordatorios: number }>(remisionUrl(id, "/recordatorios"), { FECHAS }, req)

export const useCambiarRecordatorios = ({ mutationConfig }: MutationCfg<typeof cambiarRecordatoriosCola> = {}) =>
  useReintegracionMutation(cambiarRecordatoriosCola, mutationConfig)

/** `PUT /configuracion-remisiones/plazo` (común, V669): días hábiles; rige solo para remisiones nuevas. */
const editarPlazo = ({ ESTABLECIMIENTO, PLAZO }: { ESTABLECIMIENTO: number; PLAZO: number }, req?: AxiosRequestConfig) =>
  evalCol.putRow<ResultadoEscritura>(`${BASE_COMUN}/configuracion-remisiones/plazo`, { ESTABLECIMIENTO, PLAZO }, req)

export const useEditarPlazoRemisiones = ({ mutationConfig }: MutationCfg<typeof editarPlazoCola> = {}) =>
  useReintegracionMutation(editarPlazoCola, mutationConfig)


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const registrarRemisionCola = encolable({
  kind: "reintegracion.registrarRemision",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Registrar remisión", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: registrarRemision,
})

const responderRemisionCola = encolable({
  kind: "reintegracion.responderRemision",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Responder remisión", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: responderRemision,
})

const registrarGestionCola = encolable({
  kind: "reintegracion.registrarGestion",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Registrar gestión", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: registrarGestion,
})

const cambiarRecordatoriosCola = encolable({
  kind: "reintegracion.cambiarRecordatorios",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Cambiar recordatorios", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: cambiarRecordatorios,
})

const editarPlazoCola = encolable({
  kind: "reintegracion.editarPlazo",
  entityKey: porId("reintegracion"),
  describe: () => ({ titulo: "Editar plazo", detalle: "", ruta: "/app/gestion-estudiantil/reintegracion" }),
  invalidates: () => clavesAfectadas("reintegracion"),
  send: editarPlazo,
})
