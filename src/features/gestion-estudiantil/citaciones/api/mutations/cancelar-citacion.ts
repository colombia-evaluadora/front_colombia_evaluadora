import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable } from "@/lib/offline/outbox/encolable"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

import { BASE_CITACIONES } from "@/features/gestion-estudiantil/citaciones/api/query/use-citaciones-query"
import {
  useCitacionesMutation,
  type MutationCfg,
  type ResultadoEscritura,
} from "@/features/gestion-estudiantil/citaciones/api/mutations/use-citaciones-mutation"
import type { CancelarCitacionInput } from "@/features/gestion-estudiantil/citaciones/api/types"

/** `POST /citaciones/:ID/cancelar`: Por programar, Programada o Confirmada → Cancelada (final). */
const cancelarCitacion = encolable({
  kind: "citaciones.cancelarCitacion",
  entityKey: (p) => `citaciones:${p.id}`,
  describe: () => ({ titulo: "Cancelar citación", detalle: "", ruta: "/app/gestion-estudiantil/citaciones-compromisos" }),
  invalidates: () => clavesAfectadas("citaciones"),
  send: ({ id, MOTIVO }: CancelarCitacionInput, req?: AxiosRequestConfig) =>
    evalCol.postRow<ResultadoEscritura>(`${BASE_CITACIONES}/${id}/cancelar`, { MOTIVO: MOTIVO.trim() }, req),
})

export const useCancelarCitacion = ({ mutationConfig }: MutationCfg<typeof cancelarCitacion> = {}) =>
  useCitacionesMutation(cancelarCitacion, mutationConfig)
