import type { QueryClient } from "@tanstack/react-query"

import { planeadorKeys } from "@/features/planeador/api/query-keys"

/** Listado y historiales del seguimiento (cuelgan de un prefijo) y el detalle de la actividad, que lleva los registros de aplicación. */
export function invalidarSeguimientoAdaptaciones(queryClient: QueryClient, actividadId: number) {
  queryClient.invalidateQueries({ queryKey: planeadorKeys.actividad.seguimientoAdaptaciones(actividadId) })
  queryClient.invalidateQueries({ queryKey: planeadorKeys.actividad.detalle(actividadId), exact: true })
}
