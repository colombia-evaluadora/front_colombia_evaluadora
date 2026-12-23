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
import type { RegistrarAsistenciaInput } from "@/features/gestion-estudiantil/citaciones/api/types"

/** `POST /citaciones/:ID/asistencia`: Programada o Confirmada → Asistió o No asistió, después de la fecha y hora. */
const registrarAsistencia = encolable({
  kind: "citaciones.registrarAsistencia",
  entityKey: (p) => `citaciones:${p.id}`,
  describe: () => ({ titulo: "Asistencia a la citación", detalle: "", ruta: "/app/gestion-estudiantil/citaciones-compromisos" }),
  invalidates: () => clavesAfectadas("citaciones"),
  send: ({ id, ASISTENCIA, RESUMEN }: RegistrarAsistenciaInput, req?: AxiosRequestConfig) =>
    evalCol.postRow<ResultadoEscritura>(`${BASE_CITACIONES}/${id}/asistencia`, { ASISTENCIA, RESUMEN: RESUMEN.trim() }, req),
})

export const useRegistrarAsistencia = ({ mutationConfig }: MutationCfg<typeof registrarAsistencia> = {}) =>
  useCitacionesMutation(registrarAsistencia, mutationConfig)
