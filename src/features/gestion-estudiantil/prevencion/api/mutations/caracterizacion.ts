import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

import { BASE_PREVENCION } from "@/features/gestion-estudiantil/prevencion/api/query/use-tablero-query"
import {
  usePrevencionMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/prevencion/api/mutations/use-prevencion-mutation"
import type {
  GuardarCaracterizacionInput,
  ResultadoEscritura,
  RevisarFactoresInput,
} from "@/features/gestion-estudiantil/prevencion/api/types"

const BASE = `${BASE_PREVENCION}/caracterizaciones`

/**
 * `PUT /caracterizaciones/:MATRICULA`: guarda y confirma (queda Confirmada con fecha y autor). `DATOS` es un objeto
 * JSONB: el ParamBinder lo exige serializado (un objeto anidado se aplana y `BODY.DATOS` llega como omitido).
 */
const guardarCaracterizacion = ({ matricula, DATOS }: GuardarCaracterizacionInput, req?: AxiosRequestConfig) =>
  evalCol.putRow<ResultadoEscritura>(`${BASE}/${matricula}`, { DATOS: JSON.stringify(DATOS) }, req)

export const useGuardarCaracterizacion = ({ mutationConfig }: MutationCfg<typeof guardarCaracterizacionCola> = {}) =>
  usePrevencionMutation(guardarCaracterizacionCola, mutationConfig)

/** `POST /caracterizaciones/:MATRICULA/revision-factores`: aparte de la confirmación familiar. */
const revisarFactores = ({ matricula, ...cuerpo }: RevisarFactoresInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE}/${matricula}/revision-factores`, cuerpo, req)

export const useRevisarFactores = ({ mutationConfig }: MutationCfg<typeof revisarFactoresCola> = {}) =>
  usePrevencionMutation(revisarFactoresCola, mutationConfig)


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const guardarCaracterizacionCola = encolable({
  kind: "prevencion.guardarCaracterizacion",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Guardar caracterización", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: guardarCaracterizacion,
})

const revisarFactoresCola = encolable({
  kind: "prevencion.revisarFactores",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Revisar factores", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: revisarFactores,
})
