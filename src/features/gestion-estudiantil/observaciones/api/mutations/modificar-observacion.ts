import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable } from "@/lib/offline/outbox/encolable"
import { observacionesKeys } from "@/features/gestion-estudiantil/observaciones/api/query-keys"

import { BASE_OBSERVACIONES } from "@/features/gestion-estudiantil/observaciones/api/query/use-observaciones-query"
import {
  useObservacionesMutation,
  type MutationCfg,
  type ResultadoEscritura,
} from "@/features/gestion-estudiantil/observaciones/api/mutations/use-observaciones-mutation"
import type { ModificarObservacionInput } from "@/features/gestion-estudiantil/observaciones/api/types"

/** `PUT /observaciones-sugerencias/:ID`: solo Fecha, Título y Observación; el grupo y el destinatario no cambian. */
const modificarObservacion = encolable({
  kind: "observaciones.modificarObservacion",
  entityKey: (p) => `observaciones:${p.id}`,
  describe: () => ({ titulo: "Modificar observación", detalle: "", ruta: "/app/gestion-estudiantil/observaciones-sugerencias" }),
  invalidates: () => [observacionesKeys.all],
  send: ({ id, ...body }: ModificarObservacionInput, req?: AxiosRequestConfig) =>
    evalCol.putRow<ResultadoEscritura>(`${BASE_OBSERVACIONES}/${id}`, body, req),
})

export const useModificarObservacion = ({ mutationConfig }: MutationCfg<typeof modificarObservacion> = {}) =>
  useObservacionesMutation(modificarObservacion, mutationConfig)
