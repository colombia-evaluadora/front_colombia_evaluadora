import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import {
  toNotificacion,
  toPlanDesarrollo,
  toValoracionesEvaluacion,
  toValoracionPreliminar,
  type NotificacionRow,
  type PlanRow,
  type PreliminarRow,
  type ValoracionesRow,
} from "@/features/evaluacion-desempeno/api/rows"

const EVAL = `${BASE_DESEMPENO}/evaluaciones`

// --- Valoración (D.2.FIC.5; contrato §4.6) --------------------------------------------------------------------

export const fetchValoraciones = (id: number) => evalCol.getRow<ValoracionesRow>(`${EVAL}/${id}/valoraciones`).then(toValoracionesEvaluacion)

/**
 * `GET /evaluaciones/:id/valoraciones`: las valoraciones del ciclo con sus puntajes, promedios y calificaciones. Solo
 * para el evaluador (y para el evaluado desde Notificada): al apoyo, al superior y a quien administra el back les
 * responde 403 (Regla 3).
 */
export function useValoracionesQuery(id: number) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.valoraciones(id), queryFn: () => fetchValoraciones(id) })
}

// --- Valoración preliminar (D.2.FIC.20 a 20b; contrato §4.7) ------------------------------------------------

export const fetchPreliminar = (id: number) => evalCol.getRow<PreliminarRow>(`${EVAL}/${id}/valoracion-preliminar`).then(toValoracionPreliminar)

/** `GET /evaluaciones/:id/valoracion-preliminar`: el apoyo recibe su borrador; el evaluador, lo último enviado. */
export function usePreliminarQuery(id: number) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.preliminar(id), queryFn: () => fetchPreliminar(id) })
}

// --- Notificación (D.2.FIC.7 a 7b; contrato §4.8) ------------------------------------------------------------

export const fetchNotificacion = (id: number, fijacion?: string) =>
  evalCol
    .getRow<NotificacionRow>(`${EVAL}/${id}/notificacion${fijacion ? `?FIJACION=${encodeURIComponent(fijacion)}` : ""}`)
    .then(toNotificacion)

/** `GET /evaluaciones/:id/notificacion`: tipos disponibles, lo registrado, el protocolo firmado y el plazo de recursos. */
export function useNotificacionQuery(id: number) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.notificacion(id), queryFn: () => fetchNotificacion(id) })
}

/**
 * Desfijación del edicto para una fecha de fijación (D.2.FIC.7a): la calcula el back en días hábiles (Regla 9); el
 * front no cuenta días. Se pide de nuevo al cambiar la fecha.
 */
export function useDesfijacionQuery(id: number, fijacion: string) {
  return useQuery({
    queryKey: desempenoKeys.evaluaciones.desfijacion(id, fijacion),
    queryFn: () => fetchNotificacion(id, fijacion).then((n) => n.desfijacion),
    enabled: Boolean(fijacion),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  })
}

// --- Plan de desarrollo (D.2.FIC.8; contrato §4.9) -----------------------------------------------------------

export const fetchPlan = (id: number) => evalCol.getRow<PlanRow>(`${EVAL}/${id}/plan`).then(toPlanDesarrollo)

/** `GET /evaluaciones/:id/plan`: estado del plan y sus acciones con los avances. Solo evaluador y evaluado. */
export function usePlanQuery(id: number) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.plan(id), queryFn: () => fetchPlan(id) })
}
