import { evalCol } from "@/lib/eval-col-client"
import type { AxiosRequestConfig } from "axios"
import { altaNueva, encolable, subirArchivos } from "@/lib/offline/outbox/encolable"
import { clavesAfectadas } from "@/features/gestion-estudiantil/commons/api/invalidar-modulos"

import { BASE_COMPROMISOS } from "@/features/gestion-estudiantil/citaciones/api/query/use-compromisos-query"
import {
  useCitacionesMutation,
  type MutationCfg,
  type ResultadoEscritura,
} from "@/features/gestion-estudiantil/citaciones/api/mutations/use-citaciones-mutation"
import type { CrearCompromisoInput } from "@/features/gestion-estudiantil/citaciones/api/types"
import { subirSoporteCompromiso } from "@/features/gestion-estudiantil/citaciones/api/mutations/soporte-compromiso"

/**
 * `POST /compromisos` (CREAR): Vigente si `ACEPTADO` con `FK_ARCHIVO` (soporte ya cargado), si no
 * Pendiente de aceptación. `ITEMS` viaja como arreglo; el backend lo recibe como JSONB.
 */
const crearCompromiso = encolable({
  kind: "citaciones.crearCompromiso",
  entityKey: (p) => altaNueva("citaciones", p),
  describe: () => ({ titulo: "Nuevo compromiso", detalle: "", ruta: "/app/gestion-estudiantil/citaciones-compromisos" }),
  invalidates: () => clavesAfectadas("citaciones"),
  send: async (input: CrearCompromisoInput, req?: AxiosRequestConfig) =>
    evalCol.postRow<ResultadoEscritura>(BASE_COMPROMISOS, await subirArchivos(input, subirSoporteCompromiso), req),
})

export const useCrearCompromiso = ({ mutationConfig }: MutationCfg<typeof crearCompromiso> = {}) =>
  useCitacionesMutation(crearCompromiso, mutationConfig)
