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
import type { ReprogramarCitacionInput } from "@/features/gestion-estudiantil/citaciones/api/types"

/** `POST /citaciones/:ID/reprogramar`: Programada o Confirmada (o No asistió en casos de origen del sistema) → Programada. */
const reprogramarCitacion = encolable({
  kind: "citaciones.reprogramarCitacion",
  entityKey: (p) => `citaciones:${p.id}`,
  describe: () => ({ titulo: "Reprogramar citación", detalle: "", ruta: "/app/gestion-estudiantil/citaciones-compromisos" }),
  invalidates: () => clavesAfectadas("citaciones"),
  send: ({ id, ...body }: ReprogramarCitacionInput, req?: AxiosRequestConfig) =>
    evalCol.postRow<ResultadoEscritura>(`${BASE_CITACIONES}/${id}/reprogramar`, body, req),
})

export const useReprogramarCitacion = ({ mutationConfig }: MutationCfg<typeof reprogramarCitacion> = {}) =>
  useCitacionesMutation(reprogramarCitacion, mutationConfig)
