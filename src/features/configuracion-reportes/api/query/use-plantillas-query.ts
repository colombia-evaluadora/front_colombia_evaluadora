import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { toPaginated } from "@/lib/pagination"

import { configuracionReportesKeys } from "@/features/configuracion-reportes/api/query-keys"
import { BASE_CONFIGURACION_REPORTES } from "@/features/configuracion-reportes/api/query/use-documentos-query"
import {
  toOpcionesPlantillas,
  toPlantillaDetalle,
  toPlantillaResumen,
  toPlantillasQuery,
  type OpcionesPlantillasRow,
  type PlantillaDetalleRow,
  type PlantillaRow,
} from "@/features/configuracion-reportes/api/rows-plantillas"
import type { PlantillasParams } from "@/features/configuracion-reportes/api/types-plantillas"

export const PLANTILLAS_URL = `${BASE_CONFIGURACION_REPORTES}/plantillas-base`

export const fetchPlantillas = (params: PlantillasParams) =>
  evalCol
    .getRows<PlantillaRow>(`${PLANTILLAS_URL}?${toPlantillasQuery(params)}`)
    .then((rows) => toPaginated(rows, { pageSize: params.pageSize, map: toPlantillaResumen }))

/** `GET /configuracion-reportes/plantillas-base` (R.2.DOC.1): la plantilla base de cada documento, con orden y página del servidor. */
export function usePlantillasQuery(params: PlantillasParams, enabled = true) {
  return useQuery({
    queryKey: configuracionReportesKeys.plantillas.lista(params),
    queryFn: () => fetchPlantillas(params),
    placeholderData: (prev) => prev,
    enabled,
  })
}

/** `GET /configuracion-reportes/plantillas-base/:ID` (R.2.DOC.3 a 6, CRE.2 a 4): la plantilla base por pestañas. */
export function usePlantillaQuery(id: number) {
  return useQuery({
    queryKey: configuracionReportesKeys.plantillas.detalle(id),
    queryFn: () => evalCol.getRow<PlantillaDetalleRow>(`${PLANTILLAS_URL}/${id}`).then(toPlantillaDetalle),
    // Lo que se edita vive en el formulario: un refetch al volver a la ventana no debe pisar el borrador.
    refetchOnWindowFocus: false,
    gcTime: 0,
  })
}

/** `GET /configuracion-reportes/plantillas-base/opciones`: listas, fuentes con sus campos, estados y roles, y documentos con modelo. */
export function usePlantillasOpcionesQuery(enabled = true) {
  return useQuery({
    queryKey: configuracionReportesKeys.plantillas.opciones,
    queryFn: () => evalCol.getRow<OpcionesPlantillasRow>(`${PLANTILLAS_URL}/opciones`).then(toOpcionesPlantillas),
    staleTime: 5 * 60_000,
    enabled,
  })
}
