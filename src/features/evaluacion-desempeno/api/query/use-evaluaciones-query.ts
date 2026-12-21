import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import { toPaginated } from "@/lib/pagination"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import {
  toCompetenciaEvaluacion,
  toCompromiso,
  toEvaluacionResumen,
  toEvidencia,
  toFichaEvaluacion,
  toSeguimiento,
  type CompetenciaEvaluacionRow,
  type CompromisoRow,
  type EvaluacionRow,
  type EvaluadorCandidatoRow,
  type EvidenciaRow,
  type FichaEvaluacionRow,
  type SeguimientoRow,
} from "@/features/evaluacion-desempeno/api/rows"
import type { EvaluacionesParams } from "@/features/evaluacion-desempeno/api/types"

// --- Listado (D.2.LIS; contrato §4.1) -------------------------------------------------------------------------

/** Filtros del listado (exportado: los reusa la exportación PDF/Excel, CLAUDE.md §7). */
export const toEvaluacionesBody = (p: EvaluacionesParams) => ({
  BUSCAR: p.buscar.trim(),
  CICLO: p.ciclo ? [p.ciclo] : [],
  ESTADO: p.estado ? [p.estado] : [],
  TIPO_EVALUADO: p.tipoEvaluado ? [p.tipoEvaluado] : [],
  CON_PENDIENTES: p.conPendientes == null ? null : p.conPendientes ? "S" : "N",
  PAGE_INDEX: p.page,
  PAGE_SIZE: p.pageSize,
})

export const fetchEvaluaciones = (p: EvaluacionesParams) =>
  evalCol
    .postRows<EvaluacionRow>(`${BASE_DESEMPENO}/evaluaciones/query`, toEvaluacionesBody(p))
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toEvaluacionResumen }))

/**
 * `POST /evaluaciones/query` (D.2.LIS.1): solo las evaluaciones donde la persona es evaluador, apoyo o superior
 * jerárquico, cada una con su función y sus acciones; para el Administrador territorial, las de su alcance (D.2.LIS.5).
 */
export function useEvaluacionesQuery(params: EvaluacionesParams, enabled = true) {
  return useQuery({
    queryKey: desempenoKeys.evaluaciones.lista(params),
    queryFn: () => fetchEvaluaciones(params),
    placeholderData: (prev) => prev,
    enabled,
  })
}

// --- Ficha (D.2.FIC; contrato §4.2 a §4.5) --------------------------------------------------------------------

export const fetchFicha = (id: number) =>
  evalCol.getRow<FichaEvaluacionRow>(`${BASE_DESEMPENO}/evaluaciones/${id}`).then(toFichaEvaluacion)

/** `GET /evaluaciones/:id` (D.2.FIC.1): resumen, función, pestañas y acciones de la persona en esta evaluación. */
export function useFichaQuery(id: number | null) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.detalle(id ?? "none"), queryFn: () => fetchFicha(id!), enabled: id != null })
}

export const fetchCompetenciasEvaluacion = (id: number) =>
  evalCol.getRows<CompetenciaEvaluacionRow>(`${BASE_DESEMPENO}/evaluaciones/${id}/competencias`).then((r) => r.map(toCompetenciaEvaluacion))

/** Competencias del protocolo congelado que aplican al tipo de evaluado (combos de compromisos y evidencias). */
export function useCompetenciasEvaluacionQuery(id: number) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.competencias(id), queryFn: () => fetchCompetenciasEvaluacion(id), staleTime: 5 * 60_000 })
}

export const fetchCompromisos = (id: number) =>
  evalCol.getRows<CompromisoRow>(`${BASE_DESEMPENO}/evaluaciones/${id}/compromisos`).then((r) => r.map(toCompromiso))

/** `GET /evaluaciones/:id/compromisos` (D.2.FIC.2). */
export function useCompromisosQuery(id: number) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.compromisos(id), queryFn: () => fetchCompromisos(id) })
}

export const fetchEvidencias = (id: number) =>
  evalCol.getRows<EvidenciaRow>(`${BASE_DESEMPENO}/evaluaciones/${id}/evidencias`).then((r) => r.map(toEvidencia))

/** `GET /evaluaciones/:id/evidencias` (D.2.FIC.3): la carpeta, sin las retiradas. */
export function useEvidenciasQuery(id: number) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.evidencias(id), queryFn: () => fetchEvidencias(id) })
}

export const fetchSeguimientos = (id: number) =>
  evalCol.getRows<SeguimientoRow>(`${BASE_DESEMPENO}/evaluaciones/${id}/seguimientos`).then((r) => r.map(toSeguimiento))

/** `GET /evaluaciones/:id/seguimientos` (D.2.FIC.4): todos los ítems del cronograma, también los no registrados. */
export function useSeguimientosQuery(id: number) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.seguimientos(id), queryFn: () => fetchSeguimientos(id) })
}

export const fetchCandidatosEvaluador = (id: number) =>
  evalCol.getRows<EvaluadorCandidatoRow>(`${BASE_DESEMPENO}/evaluaciones/${id}/evaluadores-candidatos`)

/** Quiénes pueden reemplazar al evaluador (combo «Evaluador sustituto» de D.2.FIC.9). */
export function useCandidatosEvaluadorQuery(id: number) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.candidatosEvaluador(id), queryFn: () => fetchCandidatosEvaluador(id) })
}
