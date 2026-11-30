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
import type { AnularObservacionInput } from "@/features/gestion-estudiantil/observaciones/api/types"

/** `PUT /observaciones-sugerencias/:ID/anular` (Regla 3): se anula con motivo, no se elimina. Solo RECTOR y COORDINADOR. */
const anularObservacion = encolable({
  kind: "observaciones.anularObservacion",
  entityKey: (p) => `observaciones:${p.id}`,
  describe: () => ({ titulo: "Anular observación", detalle: "", ruta: "/app/gestion-estudiantil/observaciones-sugerencias" }),
  invalidates: () => [observacionesKeys.all],
  send: ({ id, MOTIVO }: AnularObservacionInput, req?: AxiosRequestConfig) =>
    evalCol.putRow<ResultadoEscritura>(`${BASE_OBSERVACIONES}/${id}/anular`, { MOTIVO: MOTIVO.trim() }, req),
})

export const useAnularObservacion = ({ mutationConfig }: MutationCfg<typeof anularObservacion> = {}) =>
  useObservacionesMutation(anularObservacion, mutationConfig)
