import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { BASE_CONFIGURACION_REPORTES } from "@/features/configuracion-reportes/api/query/use-documentos-query"
import { toDocumentoCreado, type DocumentoCreadoRow } from "@/features/configuracion-reportes/api/rows-plantillas"
import type { FuenteDocumentoCreado } from "@/features/configuracion-reportes/api/types-plantillas"

/**
 * `GET /configuracion-reportes/documentos-creados?FUENTE=…` (R.2.CRE.5 y 6): los documentos creados que el usuario puede
 * generar en Matrícula o en Funcionarios. Se pide una vez por vista, aunque lo lean todas las filas.
 */
export function useDocumentosCreadosQuery(fuente: FuenteDocumentoCreado) {
  return useQuery({
    queryKey: configuracionReportesKeys.documentosCreados(fuente),
    queryFn: () => evalCol.getRows<DocumentoCreadoRow>(`${BASE_CONFIGURACION_REPORTES}/documentos-creados?FUENTE=${fuente}`).then((rows) => rows.map(toDocumentoCreado)),
    staleTime: 5 * 60_000,
    // Cada fila monta un observador: si la consulta falló, las filas nuevas no la repiten.
    retryOnMount: false,
  })
}
