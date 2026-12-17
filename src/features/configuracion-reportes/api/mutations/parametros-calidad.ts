import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { descartarEtiquetaDeAuditoria } from "@/features/configuracion-reportes/api/etiqueta-auditoria"
import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { PARAMETROS_CALIDAD_URL } from "@/features/configuracion-reportes/api/query/use-parametros-calidad-query"
import { toCalidadBody, toDetalleCalidad, toNuevaVersionCalidad } from "@/features/configuracion-reportes/api/rows-calidad"
import { toResultadoActivacion } from "@/features/configuracion-reportes/api/rows-reportes-externos"
import type { CalidadValores, VersionCalidad } from "@/features/configuracion-reportes/api/types-calidad"

const invalidar = (queryClient: QueryClient) => {
  descartarEtiquetaDeAuditoria()
  void queryClient.invalidateQueries({ queryKey: configuracionReportesKeys.parametrosCalidad.all })
}

/** `POST /configuracion-reportes/parametros-calidad/nueva-version` (R.3.CAL.3): Borrador copia de la Activa. */
export function useNuevaVersionCalidad() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => evalCol.postRow<object>(`${PARAMETROS_CALIDAD_URL}/nueva-version`).then(toNuevaVersionCalidad),
    onSuccess: () => invalidar(queryClient),
  })
}

/** `PUT .../:ID` (R.3.CAL.1): guarda el Borrador; cortes, edades y ciclos reemplazan a los anteriores. */
export function useGuardarCalidad() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, valores }: { id: number; valores: CalidadValores }) =>
      evalCol.putRow<object>(`${PARAMETROS_CALIDAD_URL}/${id}`, toCalidadBody(valores)).then(toDetalleCalidad),
    onSuccess: (detalle, { id }) => {
      queryClient.setQueryData(configuracionReportesKeys.parametrosCalidad.detalle(id), detalle)
      invalidar(queryClient)
    },
  })
}

/** `PATCH .../:ID/activar` (R.3.CAL.2). */
export function useActivarCalidad() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => evalCol.patchRow<object>(`${PARAMETROS_CALIDAD_URL}/${id}/activar`).then(toResultadoActivacion),
    onSuccess: () => invalidar(queryClient),
  })
}

/** `PATCH .../:ID/eliminar`: solo el Borrador. */
export function useEliminarCalidad() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => evalCol.patchRow<{ pk: number | string }>(`${PARAMETROS_CALIDAD_URL}/${id}/eliminar`),
    onSuccess: (_, id) => {
      // Sin la fila en la lista el editor se desmonta antes de que el refetch pida el detalle ya eliminado (404).
      queryClient.setQueryData<VersionCalidad[]>(configuracionReportesKeys.parametrosCalidad.lista, (v) => v?.filter((x) => x.id !== id))
      queryClient.removeQueries({ queryKey: configuracionReportesKeys.parametrosCalidad.detalle(id) })
      invalidar(queryClient)
    },
  })
}
