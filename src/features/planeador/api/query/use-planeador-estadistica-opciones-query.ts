import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { toOpcion, type OpcionRow } from "@/features/academic-management/reports/api/query/use-estadistica-query"
import type { OpcionEstadistica } from "@/features/academic-management/reports/api/types/estadistica"
import { planeadorKeys } from "@/features/planeador/api/query-keys"

/** `POST /planeador/estadistica/opciones`: períodos de evaluación y grupos que dicta quien pregunta, más «Agrupar por» y «Mostrar». */
export async function fetchOpcionesPlaneadorEstadistica(): Promise<OpcionEstadistica[]> {
  const rows = await evalCol.postRows<OpcionRow>("/planeador/estadistica/opciones", {})
  return rows.map(toOpcion)
}

export function usePlaneadorEstadisticaOpcionesQuery() {
  return useQuery({
    queryKey: planeadorKeys.estadisticaOpciones(),
    queryFn: fetchOpcionesPlaneadorEstadistica,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 5,
  })
}
