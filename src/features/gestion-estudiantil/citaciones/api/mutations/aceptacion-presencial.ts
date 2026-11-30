import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable } from "@/lib/offline/outbox/encolable"
import { citacionesKeys } from "@/features/gestion-estudiantil/citaciones/api/query-keys"

import { BASE_COMPROMISOS } from "@/features/gestion-estudiantil/citaciones/api/query/use-compromisos-query"
import {
  useCitacionesMutation,
  type MutationCfg,
  type ResultadoEscritura,
} from "@/features/gestion-estudiantil/citaciones/api/mutations/use-citaciones-mutation"
import type { AceptacionPresencialInput } from "@/features/gestion-estudiantil/citaciones/api/types"

/** `POST /compromisos/:ID/aceptacion-presencial`: Pendiente de aceptación → Vigente, con el soporte firmado ya cargado. */
const registrarAceptacionPresencial = encolable({
  kind: "citaciones.registrarAceptacionPresencial",
  entityKey: (p) => `citaciones:${p.id}`,
  describe: () => ({ titulo: "Aceptación presencial del compromiso", detalle: "", ruta: "/app/gestion-estudiantil/citaciones-compromisos" }),
  invalidates: () => [citacionesKeys.all],
  send: ({ id, FK_ARCHIVO }: AceptacionPresencialInput, req?: AxiosRequestConfig) =>
    evalCol.postRow<ResultadoEscritura>(`${BASE_COMPROMISOS}/${id}/aceptacion-presencial`, { FK_ARCHIVO }, req),
})

export const useRegistrarAceptacionPresencial = ({
  mutationConfig,
}: MutationCfg<typeof registrarAceptacionPresencial> = {}) =>
  useCitacionesMutation(registrarAceptacionPresencial, mutationConfig)
