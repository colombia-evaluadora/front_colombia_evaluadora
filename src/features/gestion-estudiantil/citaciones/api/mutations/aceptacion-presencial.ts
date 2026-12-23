import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { encolable, subirArchivos } from "@/lib/offline/outbox/encolable"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

import { BASE_COMPROMISOS } from "@/features/gestion-estudiantil/citaciones/api/query/use-compromisos-query"
import {
  useCitacionesMutation,
  type MutationCfg,
  type ResultadoEscritura,
} from "@/features/gestion-estudiantil/citaciones/api/mutations/use-citaciones-mutation"
import type { AceptacionPresencialInput } from "@/features/gestion-estudiantil/citaciones/api/types"
import { subirSoporteCompromiso } from "@/features/gestion-estudiantil/citaciones/api/mutations/soporte-compromiso"

/** `POST /compromisos/:ID/aceptacion-presencial`: Pendiente de aceptación → Vigente, con el soporte firmado ya cargado. */
const registrarAceptacionPresencial = encolable({
  kind: "citaciones.registrarAceptacionPresencial",
  entityKey: (p) => `citaciones:${p.id}`,
  describe: () => ({ titulo: "Aceptación presencial del compromiso", detalle: "", ruta: "/app/gestion-estudiantil/citaciones-compromisos" }),
  invalidates: () => clavesAfectadas("citaciones"),
  send: async ({ id, FK_ARCHIVO }: AceptacionPresencialInput, req?: AxiosRequestConfig) =>
    evalCol.postRow<ResultadoEscritura>(`${BASE_COMPROMISOS}/${id}/aceptacion-presencial`, await subirArchivos({ FK_ARCHIVO }, subirSoporteCompromiso), req),
})

export const useRegistrarAceptacionPresencial = ({
  mutationConfig,
}: MutationCfg<typeof registrarAceptacionPresencial> = {}) =>
  useCitacionesMutation(registrarAceptacionPresencial, mutationConfig)
