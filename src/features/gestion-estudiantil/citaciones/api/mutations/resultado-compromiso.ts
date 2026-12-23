import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable } from "@/lib/offline/outbox/encolable"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

import { BASE_COMPROMISOS } from "@/features/gestion-estudiantil/citaciones/api/query/use-compromisos-query"
import {
  useCitacionesMutation,
  type MutationCfg,
  type ResultadoEscritura,
} from "@/features/gestion-estudiantil/citaciones/api/mutations/use-citaciones-mutation"
import type { ResultadoCompromisoInput } from "@/features/gestion-estudiantil/citaciones/api/types"

/** `POST /compromisos/:ID/resultado`: Vigente → Cumplido o Incumplido (final); solo quien lo creó. */
const registrarResultado = encolable({
  kind: "citaciones.registrarResultado",
  entityKey: (p) => `citaciones:${p.id}`,
  describe: () => ({ titulo: "Resultado del compromiso", detalle: "", ruta: "/app/gestion-estudiantil/citaciones-compromisos" }),
  invalidates: () => clavesAfectadas("citaciones"),
  send: ({ id, RESULTADO, OBSERVACION }: ResultadoCompromisoInput, req?: AxiosRequestConfig) =>
    evalCol.postRow<ResultadoEscritura>(`${BASE_COMPROMISOS}/${id}/resultado`, {
    RESULTADO,
    OBSERVACION: OBSERVACION?.trim() || null,
  }, req),
})

export const useRegistrarResultado = ({ mutationConfig }: MutationCfg<typeof registrarResultado> = {}) =>
  useCitacionesMutation(registrarResultado, mutationConfig)
