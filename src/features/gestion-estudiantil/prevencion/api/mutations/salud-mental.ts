import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { prevencionKeys } from "@/features/gestion-estudiantil/prevencion/api/query-keys"

import { BASE_PREVENCION } from "@/features/gestion-estudiantil/prevencion/api/query/use-tablero-query"
import {
  usePrevencionMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/prevencion/api/mutations/use-prevencion-mutation"
import type {
  AtencionSenalInput,
  ReportarSenalInput,
  ResultadoEscritura,
  ValorarSenalInput,
} from "@/features/gestion-estudiantil/prevencion/api/types"

/** `POST /salud-mental`: reporta la señal (queda Por valorar). */
const reportarSenal = (input: ReportarSenalInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/salud-mental`, {
    ...input,
    LO_OBSERVADO: input.LO_OBSERVADO.trim(),
  }, req)

export const useReportarSenal = ({ mutationConfig }: MutationCfg<typeof reportarSenalCola> = {}) =>
  usePrevencionMutation(reportarSenalCola, mutationConfig)

/** `POST /salud-mental/:ID/valoracion`: valora o revalora; Crítico o Vital activan la ruta de remisión. */
const valorarSenal = ({ id, FK_SEVERIDAD, NOTAS }: ValorarSenalInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/salud-mental/${id}/valoracion`, {
    FK_SEVERIDAD,
    NOTAS: NOTAS.trim(),
  }, req)

export const useValorarSenal = ({ mutationConfig }: MutationCfg<typeof valorarSenalCola> = {}) =>
  usePrevencionMutation(valorarSenalCola, mutationConfig)

/** `POST /salud-mental/:ID/atenciones`: con FK_ENTIDAD la señal pasa a Remitida; sin ella, a En atención. */
const registrarAtencion = ({ id, ACCION, FK_ENTIDAD, FECHA }: AtencionSenalInput, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/salud-mental/${id}/atenciones`, {
    ACCION: ACCION.trim(),
    FK_ENTIDAD,
    FECHA,
  }, req)

export const useRegistrarAtencion = ({ mutationConfig }: MutationCfg<typeof registrarAtencionCola> = {}) =>
  usePrevencionMutation(registrarAtencionCola, mutationConfig)

/** `POST /salud-mental/:ID/cerrar`: final; 400 si la señal no está valorada. */
const cerrarSenal = ({ id }: { id: number }, req?: AxiosRequestConfig) =>
  evalCol.postRow<ResultadoEscritura>(`${BASE_PREVENCION}/salud-mental/${id}/cerrar`, {}, req)

export const useCerrarSenal = ({ mutationConfig }: MutationCfg<typeof cerrarSenalCola> = {}) =>
  usePrevencionMutation(cerrarSenalCola, mutationConfig)


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const reportarSenalCola = encolable({
  kind: "prevencion.reportarSenal",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Reportar señal", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => [prevencionKeys.all],
  send: reportarSenal,
})

const valorarSenalCola = encolable({
  kind: "prevencion.valorarSenal",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Valorar señal", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => [prevencionKeys.all],
  send: valorarSenal,
})

const registrarAtencionCola = encolable({
  kind: "prevencion.registrarAtencion",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Registrar atención", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => [prevencionKeys.all],
  send: registrarAtencion,
})

const cerrarSenalCola = encolable({
  kind: "prevencion.cerrarSenal",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Cerrar señal", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => [prevencionKeys.all],
  send: cerrarSenal,
})
