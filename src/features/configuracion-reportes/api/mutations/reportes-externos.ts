import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { descartarEtiquetaDeAuditoria } from "@/features/configuracion-reportes/api/etiqueta-auditoria"
import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { REPORTES_EXTERNOS_URL } from "@/features/configuracion-reportes/api/query/use-reportes-externos-query"
import {
  toCabeceraBody,
  toColumnaBody,
  toEquivalenciasBody,
  toReporteCreado,
  toReporteDetalle,
  toResultadoActivacion,
} from "@/features/configuracion-reportes/api/rows-reportes-externos"
import type { CabeceraReporteValores, ColumnaValores } from "@/features/configuracion-reportes/api/types-reportes-externos"

const invalidar = (queryClient: QueryClient) => {
  descartarEtiquetaDeAuditoria()
  void queryClient.invalidateQueries({ queryKey: configuracionReportesKeys.reportesExternos.all })
}

/** `POST /configuracion-reportes/reportes-externos` (R.3.REP.4): crea el reporte en Borrador con la versión año.1. */
export function useCrearReporteExterno() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (valores: CabeceraReporteValores) => evalCol.postRow<object>(REPORTES_EXTERNOS_URL, toCabeceraBody(valores)).then(toReporteCreado),
    onSuccess: () => invalidar(queryClient),
  })
}

/** `PUT .../:ID` (R.3.CFG.1): guarda la cabecera de un Borrador y devuelve el detalle. */
export function useGuardarReporteExterno() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, valores }: { id: number; valores: CabeceraReporteValores }) =>
      evalCol.putRow<object>(`${REPORTES_EXTERNOS_URL}/${id}`, toCabeceraBody(valores)).then(toReporteDetalle),
    onSuccess: (detalle, { id }) => {
      queryClient.setQueryData(configuracionReportesKeys.reportesExternos.detalle(id), detalle)
      invalidar(queryClient)
    },
  })
}

type VariablesColumna = { id: number; columna: number; valores: ColumnaValores }

/** Las escrituras de columna devuelven el detalle del reporte. */
export function useGuardarColumnaReporte() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, columna, valores }: Omit<VariablesColumna, "columna"> & { columna: number | null }) => {
      const body = toColumnaBody(valores)
      const url = `${REPORTES_EXTERNOS_URL}/${id}/columnas`
      return (columna == null ? evalCol.postRow<object>(url, body) : evalCol.putRow<object>(`${url}/${columna}`, body)).then(toReporteDetalle)
    },
    onSuccess: (detalle, { id }) => {
      queryClient.setQueryData(configuracionReportesKeys.reportesExternos.detalle(id), detalle)
      invalidar(queryClient)
    },
  })
}

/** `PATCH .../:ID/columnas/:COLUMNA/eliminar`. */
export function useEliminarColumnaReporte() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, columna }: { id: number; columna: number }) =>
      evalCol.patchRow<object>(`${REPORTES_EXTERNOS_URL}/${id}/columnas/${columna}/eliminar`).then(toReporteDetalle),
    onSuccess: (detalle, { id }) => {
      queryClient.setQueryData(configuracionReportesKeys.reportesExternos.detalle(id), detalle)
      invalidar(queryClient)
    },
  })
}

/** `PUT .../:ID/columnas/:COLUMNA/equivalencias` (R.3.CFG.4): EQUIVALENCIAS viaja como JSON serializado. */
export function useAplicarEquivalencias() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, columna, items }: { id: number; columna: number; items: { valor: number; codigo: string }[] }) =>
      evalCol.put(`${REPORTES_EXTERNOS_URL}/${id}/columnas/${columna}/equivalencias`, toEquivalenciasBody(items)),
    onSuccess: () => invalidar(queryClient),
  })
}

/** `PATCH .../:ID/activar` (R.3.CFG.5): la versión Activa anterior pasa a Inactivo. */
export function useActivarReporteExterno() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => evalCol.patchRow<object>(`${REPORTES_EXTERNOS_URL}/${id}/activar`).then(toResultadoActivacion),
    onSuccess: () => invalidar(queryClient),
  })
}

/** `POST .../:ID/nueva-version` (R.3.CFG.6): copia la versión Activa en un Borrador. */
export function useNuevaVersionReporteExterno() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => evalCol.postRow<object>(`${REPORTES_EXTERNOS_URL}/${id}/nueva-version`).then(toReporteCreado),
    onSuccess: () => invalidar(queryClient),
  })
}

/** `PATCH .../:ID/inactivar`. */
export function useInactivarReporteExterno() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => evalCol.patchRow<object>(`${REPORTES_EXTERNOS_URL}/${id}/inactivar`),
    onSuccess: () => invalidar(queryClient),
  })
}

/** `PATCH .../:ID/eliminar`: solo un Borrador que nunca se generó. */
export function useEliminarReporteExterno() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => evalCol.patchRow<{ pk: number | string }>(`${REPORTES_EXTERNOS_URL}/${id}/eliminar`),
    onSuccess: () => invalidar(queryClient),
  })
}
