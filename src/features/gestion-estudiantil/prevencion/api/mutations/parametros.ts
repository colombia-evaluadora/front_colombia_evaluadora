import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable, porId } from "@/lib/offline/outbox/encolable"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

import { BASE_PREVENCION } from "@/features/gestion-estudiantil/prevencion/api/query/use-tablero-query"
import {
  usePrevencionMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/prevencion/api/mutations/use-prevencion-mutation"
import type { GuardarParametrosInput, ResultadoEscritura } from "@/features/gestion-estudiantil/prevencion/api/types"

/** `PUT /parametros` (Rector): rigen las alertas de todo el establecimiento. */
const guardarParametros = (input: GuardarParametrosInput, req?: AxiosRequestConfig) =>
  evalCol.putRow<ResultadoEscritura>(`${BASE_PREVENCION}/parametros`, input, req)

export const useGuardarParametros = ({ mutationConfig }: MutationCfg<typeof guardarParametrosCola> = {}) =>
  usePrevencionMutation(guardarParametrosCola, mutationConfig)


// Fase 2 offline: estas mutaciones se encolan sin red y se envían solas al reconectar (`encolable`).
const guardarParametrosCola = encolable({
  kind: "prevencion.guardarParametros",
  entityKey: porId("prevencion"),
  describe: () => ({ titulo: "Guardar parámetros", detalle: "", ruta: "/app/gestion-estudiantil/prevencion-retencion" }),
  invalidates: () => clavesAfectadas("prevencion"),
  send: guardarParametros,
})
