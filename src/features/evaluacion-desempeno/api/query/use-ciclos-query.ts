import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import { toPaginated } from "@/lib/pagination"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import {
  toAperturaCiclo,
  toAperturaCicloRectores,
  toCalculoParticipante,
  toCicloDetalle,
  toCicloRectores,
  toCicloResumen,
  toConteoCierre,
  toEvaluacionRector,
  toParticipante,
  toParticipanteDetalle,
  toPeriodosBody,
  type AperturaCicloRectoresRow,
  type AperturaCicloRow,
  type CalculoParticipanteRow,
  type CicloDetalleRow,
  type CicloRectoresRow,
  type CicloRow,
  type ConteoCierreRow,
  type EvaluacionRectorRow,
  type FuncionarioRow,
  type ParticipanteDetalleRow,
  type ParticipanteRow,
  type UsuarioTerritorialRow,
} from "@/features/evaluacion-desempeno/api/rows"
import type {
  CiclosParams,
  FuncionarioRef,
  ParticipantesParams,
  PeriodoServicio,
  RectoresParams,
  SedeJornadaApoyo,
} from "@/features/evaluacion-desempeno/api/types"

// --- Ciclos del establecimiento (D.1.CIC; contrato §3.1) ----------------------------------------------------

/** Filtros del listado de ciclos (exportado: lo reusaría una exportación). */
export const toCiclosBody = (p: CiclosParams) => ({
  BUSCAR: p.buscar.trim(),
  ANIO: p.anio ? [p.anio] : [],
  CALENDARIO: p.calendario ? [p.calendario] : [],
  ESTADO: p.estado ? [p.estado] : [],
  PAGE_INDEX: p.page,
  PAGE_SIZE: p.pageSize,
})

export const fetchCiclos = (p: CiclosParams) =>
  evalCol
    .postRows<CicloRow>(`${BASE_DESEMPENO}/ciclos/query`, toCiclosBody(p))
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toCicloResumen }))

/** `POST /ciclos/query` (D.1.CIC.1): los ciclos del establecimiento, solo con cantidades. */
export function useCiclosQuery(params: CiclosParams, enabled = true) {
  return useQuery({
    queryKey: desempenoKeys.ciclos.lista(params),
    queryFn: () => fetchCiclos(params),
    placeholderData: (prev) => prev,
    enabled,
  })
}

export const fetchAperturaCiclo = () => evalCol.getRow<AperturaCicloRow>(`${BASE_DESEMPENO}/ciclos/apertura`).then(toAperturaCiclo)

/** `GET /ciclos/apertura` (D.1.CIC.3): establecimientos, cronogramas publicados y ciclos que ya existen. */
export function useAperturaCicloQuery() {
  return useQuery({ queryKey: desempenoKeys.ciclos.apertura, queryFn: fetchAperturaCiclo })
}

export const fetchCiclo = (id: number) => evalCol.getRow<CicloDetalleRow>(`${BASE_DESEMPENO}/ciclos/${id}`).then(toCicloDetalle)

/** `GET /ciclos/:id` (D.1.CIC.5): avance por etapa y cantidades por estado, sin nombres. */
export function useCicloQuery(id: number | null) {
  return useQuery({ queryKey: desempenoKeys.ciclos.detalle(id ?? "none"), queryFn: () => fetchCiclo(id!), enabled: id != null })
}

export const fetchConteoCierre = (id: number, para: "cierre" | "reapertura" = "cierre") =>
  evalCol.getRow<ConteoCierreRow>(`${BASE_DESEMPENO}/ciclos/${id}/${para}`).then(toConteoCierre)

/** Conteo por estado de la advertencia de Cerrar (`/cierre`, D.1.CIC.4) o Reabrir (`/reapertura`, D.1.REC.4). */
export function useConteoCierreQuery(id: number | null, para: "cierre" | "reapertura") {
  return useQuery({
    queryKey: [...desempenoKeys.ciclos.cierre(id ?? "none"), para],
    queryFn: () => fetchConteoCierre(id!, para),
    enabled: id != null,
  })
}

// --- Participantes (D.1.PAR; contrato §3.2) -----------------------------------------------------------------

export const toParticipantesBody = (p: ParticipantesParams) => ({
  BUSCAR: p.buscar.trim(),
  TIPO_EVALUADO: p.tipoEvaluado ? [p.tipoEvaluado] : [],
  ELEGIBLE: p.elegible == null ? null : p.elegible ? "S" : "N",
  PAGE_INDEX: p.page,
  PAGE_SIZE: p.pageSize,
})

export const fetchParticipantes = (cicloId: number, p: ParticipantesParams) =>
  evalCol
    .postRows<ParticipanteRow>(`${BASE_DESEMPENO}/ciclos/${cicloId}/participantes/query`, toParticipantesBody(p))
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toParticipante }))

/** `POST /ciclos/:id/participantes/query` (D.1.PAR.1). */
export function useParticipantesQuery(cicloId: number, params: ParticipantesParams, enabled = true) {
  return useQuery({
    queryKey: desempenoKeys.ciclos.participantes(cicloId, params),
    queryFn: () => fetchParticipantes(cicloId, params),
    placeholderData: (prev) => prev,
    enabled,
  })
}

export const fetchParticipante = (cicloId: number, idEvaluacion: number) =>
  evalCol
    .getRow<ParticipanteDetalleRow>(`${BASE_DESEMPENO}/ciclos/${cicloId}/participantes/${idEvaluacion}`)
    .then(toParticipanteDetalle)

/** «Ver participante»: el detalle de solo lectura, sin calificaciones. */
export function useParticipanteQuery(cicloId: number, idEvaluacion: number | null) {
  return useQuery({
    queryKey: desempenoKeys.ciclos.participante(cicloId, idEvaluacion ?? "none"),
    queryFn: () => fetchParticipante(cicloId, idEvaluacion!),
    enabled: idEvaluacion != null,
  })
}

const toFuncionarios = (rows: FuncionarioRow[]): FuncionarioRef[] =>
  rows.map((r) => ({ id: r.id, nombre: r.nombre, tipoDocumento: r.tipo_documento, documento: r.documento, cargo: r.cargo }))

export const fetchCandidatos = (cicloId: number) =>
  evalCol.getRows<FuncionarioRow>(`${BASE_DESEMPENO}/ciclos/${cicloId}/participantes/candidatos`).then(toFuncionarios)

/** Funcionarios del establecimiento que aún no participan (combo Funcionario de D.1.PAR.3). */
export function useCandidatosQuery(cicloId: number) {
  return useQuery({ queryKey: desempenoKeys.ciclos.candidatos(cicloId), queryFn: () => fetchCandidatos(cicloId) })
}

export const fetchCandidatosApoyo = (cicloId: number) =>
  evalCol.getRows<FuncionarioRow>(`${BASE_DESEMPENO}/ciclos/${cicloId}/apoyos/candidatos`).then(toFuncionarios)

/** Quiénes pueden ser apoyo del evaluador (combo Funcionarios de D.1.PAR.5). */
export function useCandidatosApoyoQuery(cicloId: number) {
  return useQuery({ queryKey: desempenoKeys.ciclos.candidatosApoyo(cicloId), queryFn: () => fetchCandidatosApoyo(cicloId) })
}

interface SedeJornadaApoyoRow {
  sede_id: number
  sede: string
  jornada: string
  jornada_nombre: string
}

export const fetchSedesJornadasApoyo = (cicloId: number) =>
  evalCol
    .getRows<SedeJornadaApoyoRow>(`${BASE_DESEMPENO}/ciclos/${cicloId}/apoyos/sedes-jornadas`)
    .then((rows) => rows.map((r): SedeJornadaApoyo => ({ sedeId: r.sede_id, sede: r.sede, jornada: r.jornada, jornadaNombre: r.jornada_nombre })))

/** Sedes y jornadas para el alcance «Por sede y jornada» de D.1.PAR.5. */
export function useSedesJornadasApoyoQuery(cicloId: number, enabled: boolean) {
  return useQuery({
    queryKey: desempenoKeys.ciclos.sedesJornadasApoyo(cicloId),
    queryFn: () => fetchSedesJornadasApoyo(cicloId),
    enabled,
  })
}

export const calcularParticipanteRemoto =(cicloId: number, periodos: PeriodoServicio[], condicion: string) =>
  evalCol
    .postRow<CalculoParticipanteRow>(`${BASE_DESEMPENO}/ciclos/${cicloId}/participantes/calcular`, {
      PERIODOS: toPeriodosBody(periodos),
      CONDICION_VINCULACION: condicion || null,
    })
    .then(toCalculoParticipante)

/**
 * Vista previa del tipo de evaluado, los meses y la elegibilidad (`POST /participantes/calcular`): la calcula el back
 * (Regla 5) con los períodos completos.
 */
export function useCalculoParticipanteQuery(cicloId: number, periodos: PeriodoServicio[], condicion: string, enabled: boolean) {
  return useQuery({
    queryKey: [...desempenoKeys.ciclos.detalle(cicloId), "calculo", periodos, condicion],
    queryFn: () => calcularParticipanteRemoto(cicloId, periodos, condicion),
    enabled,
    placeholderData: (prev) => prev,
    staleTime: Infinity,
  })
}

// --- Vista territorial (D.1.REC; contrato §3.3) -------------------------------------------------------------

export const fetchCiclosEstablecimientos = (p: CiclosParams) =>
  evalCol
    .postRows<CicloRow>(`${BASE_DESEMPENO}/ciclos-establecimientos/query`, toCiclosBody(p))
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toCicloResumen }))

/** `POST /ciclos-establecimientos/query` (D.1.REC.2): todos los ciclos de la instalación, solo con cantidades. */
export function useCiclosEstablecimientosQuery(params: CiclosParams, enabled = true) {
  return useQuery({
    queryKey: desempenoKeys.ciclos.establecimientos(params),
    queryFn: () => fetchCiclosEstablecimientos(params),
    placeholderData: (prev) => prev,
    enabled,
  })
}

export const fetchCicloRectoresActual = () =>
  evalCol.getRows<CicloRectoresRow>(`${BASE_DESEMPENO}/ciclos-rectores/actual`).then((r) => (r[0] ? toCicloRectores(r[0]) : null))

/** Cabecera de la pestaña Ciclo de rectores (D.1.REC.1); null = estado vacío (D.1.REC.5). */
export function useCicloRectoresActualQuery(enabled = true) {
  return useQuery({ queryKey: desempenoKeys.ciclos.rectores.actual, queryFn: fetchCicloRectoresActual, enabled })
}

export const toRectoresBody = (cicloId: number, p: RectoresParams) => ({
  FK_CICLO: cicloId,
  BUSCAR: p.buscar.trim(),
  ESTADO: p.estado ? [p.estado] : [],
  EVALUADOR_RECTORES: p.evaluador ? [p.evaluador] : [],
  PAGE_INDEX: p.page,
  PAGE_SIZE: p.pageSize,
})

export const fetchRectores = (cicloId: number, p: RectoresParams) =>
  evalCol
    .postRows<EvaluacionRectorRow>(`${BASE_DESEMPENO}/ciclos-rectores/query`, toRectoresBody(cicloId, p))
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toEvaluacionRector }))

/** `POST /ciclos-rectores/query` (D.1.REC.1). */
export function useRectoresQuery(cicloId: number | null, params: RectoresParams) {
  return useQuery({
    queryKey: desempenoKeys.ciclos.rectores.lista(cicloId ?? "none", params),
    queryFn: () => fetchRectores(cicloId!, params),
    placeholderData: (prev) => prev,
    enabled: cicloId != null,
  })
}

export const fetchAperturaCicloRectores = () =>
  evalCol.getRow<AperturaCicloRectoresRow>(`${BASE_DESEMPENO}/ciclos-rectores/apertura`).then(toAperturaCicloRectores)

/** `GET /ciclos-rectores/apertura` (D.1.REC.5): cronogramas y cuántos rectores elegibles se incluyen. */
export function useAperturaCicloRectoresQuery() {
  return useQuery({ queryKey: desempenoKeys.ciclos.rectores.apertura, queryFn: fetchAperturaCicloRectores })
}

export const fetchEvaluadoresRectores = (cicloId: number) =>
  evalCol.getRows<{ id: number; nombre: string }>(`${BASE_DESEMPENO}/ciclos-rectores/${cicloId}/evaluadores`)

/** Evaluadores de rectores del ciclo (solo lectura en D.1.REC.7). */
export function useEvaluadoresRectoresQuery(cicloId: number | null) {
  return useQuery({
    queryKey: desempenoKeys.ciclos.rectores.evaluadores(cicloId ?? "none"),
    queryFn: () => fetchEvaluadoresRectores(cicloId!),
    enabled: cicloId != null,
  })
}

export const fetchUsuariosTerritoriales = () => evalCol.getRows<UsuarioTerritorialRow>(`${BASE_DESEMPENO}/usuarios-territoriales`)

/** Usuarios con rol territorial (evaluador de rectores, superior jerárquico y el filtro Evaluador de rectores). */
export function useUsuariosTerritorialesQuery() {
  return useQuery({ queryKey: desempenoKeys.ciclos.usuariosTerritoriales, queryFn: fetchUsuariosTerritoriales, staleTime: 5 * 60_000 })
}
