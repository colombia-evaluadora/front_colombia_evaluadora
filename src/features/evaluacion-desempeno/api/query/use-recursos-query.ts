import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import { toPaginated } from "@/lib/pagination"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import {
  toEvaluacionImpedimento,
  toRecursoDetalle,
  toRecursoResumen,
  toSolicitudDetalle,
  toSolicitudResumen,
  type EvaluacionImpedimentoRow,
  type RecursoDetalleRow,
  type RecursoRow,
  type SolicitudDetalleRow,
  type SolicitudRow,
  type SustitutoRow,
} from "@/features/evaluacion-desempeno/api/rows"
import type { RecursosParams, SolicitudesParams } from "@/features/evaluacion-desempeno/api/types"

// --- Recursos (D.3.REC; contrato §5) ----------------------------------------------------------------------------

/** Filtros del listado de recursos (exportado, como los demás listados del módulo). */
export const toRecursosBody = (p: RecursosParams) => ({
  BUSCAR: p.buscar.trim(),
  ESTADO: p.estado ? [p.estado] : [],
  PAGE_INDEX: p.page,
  PAGE_SIZE: p.pageSize,
})

export const fetchRecursos = (p: RecursosParams) =>
  evalCol
    .postRows<RecursoRow>(`${BASE_DESEMPENO}/recursos/query`, toRecursosBody(p))
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toRecursoResumen }))

/**
 * `POST /recursos/query` (D.3.REC.1): los recursos de las evaluaciones donde la persona es evaluador o superior
 * jerárquico (el Administrador territorial, los de su alcance; el evaluado, los suyos). Sin calificaciones.
 */
export function useRecursosQuery(params: RecursosParams) {
  return useQuery({ queryKey: desempenoKeys.recursos.lista(params), queryFn: () => fetchRecursos(params), placeholderData: (prev) => prev })
}

export const fetchRecurso = (id: number) => evalCol.getRow<RecursoDetalleRow>(`${BASE_DESEMPENO}/recursos/${id}`).then(toRecursoDetalle)

/** `GET /recursos/:id` (D.3.REC.2, 4 y 5): las valoraciones y versiones solo llegan a quien puede verlas (Regla 3). */
export function useRecursoQuery(id: number | null) {
  return useQuery({
    queryKey: desempenoKeys.recursos.detalle(id ?? "none"),
    queryFn: () => fetchRecurso(id as number),
    enabled: Boolean(id),
  })
}

// --- Solicitudes sobre el evaluador (D.3.SOL; contrato §5) ------------------------------------------------------

export const toSolicitudesBody = (p: SolicitudesParams) => ({
  BUSCAR: p.buscar.trim(),
  TIPO: p.tipo ? [p.tipo] : [],
  ESTADO: p.estado ? [p.estado] : [],
  PAGE_INDEX: p.page,
  PAGE_SIZE: p.pageSize,
})

export const fetchSolicitudes = (p: SolicitudesParams) =>
  evalCol
    .postRows<SolicitudRow>(`${BASE_DESEMPENO}/solicitudes/query`, toSolicitudesBody(p))
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toSolicitudResumen }))

/** `POST /solicitudes/query` (D.3.SOL.1): impedimentos y recusaciones del alcance de quien consulta. */
export function useSolicitudesQuery(params: SolicitudesParams) {
  return useQuery({ queryKey: desempenoKeys.solicitudes.lista(params), queryFn: () => fetchSolicitudes(params), placeholderData: (prev) => prev })
}

export const fetchSolicitud = (id: number) => evalCol.getRow<SolicitudDetalleRow>(`${BASE_DESEMPENO}/solicitudes/${id}`).then(toSolicitudDetalle)

export function useSolicitudQuery(id: number | null) {
  return useQuery({
    queryKey: desempenoKeys.solicitudes.detalle(id ?? "none"),
    queryFn: () => fetchSolicitud(id as number),
    enabled: Boolean(id),
  })
}

/** `GET /solicitudes/:id/sustitutos` (D.3.SOL.2): quién puede reemplazar al evaluador (nunca el anterior ni el evaluado). */
export const fetchSustitutos = (id: number) => evalCol.getRows<SustitutoRow>(`${BASE_DESEMPENO}/solicitudes/${id}/sustitutos`)

export function useSustitutosQuery(id: number | null) {
  return useQuery({
    queryKey: desempenoKeys.solicitudes.sustitutos(id ?? "none"),
    queryFn: () => fetchSustitutos(id as number),
    enabled: Boolean(id),
  })
}

/** `GET /solicitudes/evaluaciones-impedimento` (D.3.SOL.3): las evaluaciones a cargo de quien consulta, sin impedimento por decidir. */
export const fetchEvaluacionesImpedimento = () =>
  evalCol.getRows<EvaluacionImpedimentoRow>(`${BASE_DESEMPENO}/solicitudes/evaluaciones-impedimento`).then((r) => r.map(toEvaluacionImpedimento))

export function useEvaluacionesImpedimentoQuery(enabled = true) {
  return useQuery({ queryKey: desempenoKeys.solicitudes.evaluacionesImpedimento, queryFn: fetchEvaluacionesImpedimento, enabled })
}
