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
import type { ProgramarCitacionInput } from "@/features/gestion-estudiantil/citaciones/api/types"

/** `POST /citaciones/:ID/programar`: Por programar → Programada. `TEXTO` solo si la citación no tiene texto fijo. */
const programarCitacion = encolable({
  kind: "citaciones.programarCitacion",
  entityKey: (p) => `citaciones:${p.id}`,
  describe: () => ({ titulo: "Programar citación", detalle: "", ruta: "/app/gestion-estudiantil/citaciones-compromisos" }),
  invalidates: () => clavesAfectadas("citaciones"),
  send: ({ id, ...body }: ProgramarCitacionInput, req?: AxiosRequestConfig) =>
    evalCol.postRow<ResultadoEscritura>(`${BASE_CITACIONES}/${id}/programar`, body, req),
})

export const useProgramarCitacion = ({ mutationConfig }: MutationCfg<typeof programarCitacion> = {}) =>
  useCitacionesMutation(programarCitacion, mutationConfig)
