import type { QueryClient } from "@tanstack/react-query"

import { invalidarListadosActividades } from "@/features/planeador/api/query/invalidar-listados-actividades"
import { invalidarRegistroResultados } from "@/features/planeador/api/mutations/invalidar-registro-resultados"
import { planeadorKeys } from "@/features/planeador/api/query-keys"

/** Guardar, habilitar, retirar o cambiar adaptaciones: el cuestionario, la actividad (instrumento, bloqueo) y sus listados. */
export function invalidarCuestionario(queryClient: QueryClient, actividadId: number) {
  queryClient.invalidateQueries({ queryKey: planeadorKeys.cuestionario.detalle(actividadId) })
  queryClient.invalidateQueries({ queryKey: planeadorKeys.cuestionario.revisionAll(actividadId) })
  queryClient.invalidateQueries({ queryKey: planeadorKeys.actividad.detalle(actividadId), exact: true })
  invalidarListadosActividades(queryClient)
}

/** Calificar o publicar: la revisión, el registro de resultados (planilla, resumen) y el detalle por si cambió el bloqueo. */
export function invalidarRevisionCuestionario(queryClient: QueryClient, actividadId: number) {
  queryClient.invalidateQueries({ queryKey: planeadorKeys.cuestionario.revisionAll(actividadId) })
  queryClient.invalidateQueries({ queryKey: planeadorKeys.cuestionario.detalle(actividadId) })
  invalidarRegistroResultados(queryClient, actividadId)
  queryClient.invalidateQueries({ queryKey: planeadorKeys.aprobaciones.all })
}
