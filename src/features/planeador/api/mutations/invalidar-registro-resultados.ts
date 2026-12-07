import type { QueryClient } from "@tanstack/react-query"

import { invalidarListadosActividades } from "@/features/planeador/api/query/invalidar-listados-actividades"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { invalidarCalificacionesActividad } from "@/features/planeador/api/mutations/invalidar-calificaciones"

/** Eliminar, completar o enviar cambian la planilla, el resumen y el bloqueo de edición de la actividad. */
export function invalidarRegistroResultados(queryClient: QueryClient, actividadId: number | null | undefined) {
  invalidarCalificacionesActividad(queryClient, actividadId)
  if (actividadId != null) {
    queryClient.invalidateQueries({ queryKey: planeadorKeys.actividad.registroResumen(actividadId) })
  }
  invalidarListadosActividades(queryClient, actividadId != null ? { detalleId: actividadId } : undefined)
}
