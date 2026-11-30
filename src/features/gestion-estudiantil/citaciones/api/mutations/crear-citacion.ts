import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { altaNueva, encolable } from "@/lib/offline/outbox/encolable"
import { citacionesKeys } from "@/features/gestion-estudiantil/citaciones/api/query-keys"

import { BASE_CITACIONES } from "@/features/gestion-estudiantil/citaciones/api/query/use-citaciones-query"
import {
  useCitacionesMutation,
  type MutationCfg,
  type ResultadoEscritura,
} from "@/features/gestion-estudiantil/citaciones/api/mutations/use-citaciones-mutation"
import type { CrearCitacionInput } from "@/features/gestion-estudiantil/citaciones/api/types"

/** `POST /citaciones` (CITACIONES_COMPROMISOS / CREAR): nace Programada y avisa al acudiente. */
const crearCitacion = encolable({
  kind: "citaciones.crearCitacion",
  entityKey: (p) => altaNueva("citaciones", p),
  describe: () => ({ titulo: "Nueva citación", detalle: "", ruta: "/app/gestion-estudiantil/citaciones-compromisos" }),
  invalidates: () => [citacionesKeys.all],
  send: (input: CrearCitacionInput, req?: AxiosRequestConfig) =>
    evalCol.postRow<ResultadoEscritura>(BASE_CITACIONES, input, req),
})

export const useCrearCitacion = ({ mutationConfig }: MutationCfg<typeof crearCitacion> = {}) =>
  useCitacionesMutation(crearCitacion, mutationConfig)
