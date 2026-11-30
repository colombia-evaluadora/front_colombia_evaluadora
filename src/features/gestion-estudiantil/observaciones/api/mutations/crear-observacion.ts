import type { AxiosRequestConfig } from "axios"
import { evalCol } from "@/lib/eval-col-client"
import { altaNueva, encolable } from "@/lib/offline/outbox/encolable"
import { observacionesKeys } from "@/features/gestion-estudiantil/observaciones/api/query-keys"

import { desenvolver } from "@/features/gestion-estudiantil/commons/api/jsonb"
import { BASE_OBSERVACIONES } from "@/features/gestion-estudiantil/observaciones/api/query/use-observaciones-query"
import {
  useObservacionesMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/observaciones/api/mutations/use-observaciones-mutation"
import type {
  CrearObservacionInput,
  ResultadoCrearObservacion,
} from "@/features/gestion-estudiantil/observaciones/api/types"

/**
 * `POST /observaciones-sugerencias`: un registro por grupo (Todo el grupo, Regla 34) o por estudiante
 * (Estudiantes específicos). Devuelve en `datos` los ids y a cuántos estudiantes aplica.
 */
const crearObservacion = encolable({
  kind: "observaciones.crearObservacion",
  entityKey: (p) => altaNueva("observaciones", p),
  describe: () => ({ titulo: "Nueva observación o sugerencia", detalle: "", ruta: "/app/gestion-estudiantil/observaciones-sugerencias" }),
  invalidates: () => [observacionesKeys.all],
  send: (input: CrearObservacionInput, req?: AxiosRequestConfig) =>
    evalCol
      .postWriteRows<Record<string, unknown>>(BASE_OBSERVACIONES, input, req)
      .then((r) => desenvolver<ResultadoCrearObservacion>(r[0], "datos", "No se pudo guardar la observación.")),
})

export const useCrearObservacion = ({ mutationConfig }: MutationCfg<typeof crearObservacion> = {}) =>
  useObservacionesMutation(crearObservacion, mutationConfig)
