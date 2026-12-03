import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { toPageCount } from "@/lib/pagination"

import { PIAR, PROFESIONAL_CARGO, piarKeys } from "@/features/gestion-estudiantil/inclusion/piar/api/query-keys"
import type { OrdenServidor } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import type { Opcion } from "@/features/gestion-estudiantil/commons/utils/opcion"
import {
  PROFESIONAL_SIN,
  type AjusteVersiones,
  type AvisoSedeRow,
  type Escalamiento,
  PROFESIONAL_YO,
  type AsignaturaOpcion,
  type MatriculaDisponible,
  type ParticipanteOpcion,
  type PeriodoEvaluacionOpcion,
  type PiarDetalle,
  type PiarFiltros,
  type PiarHistorial,
  type PiarRow,
  type SinPiarRow,
  type FuncionarioOpcion,
} from "@/features/gestion-estudiantil/inclusion/piar/api/types"


const id = (value: string) => (value ? Number(value) : null)

export function toPiarFilters(search: string, f: PiarFiltros) {
  return {
    SEARCH: search.trim() || null,
    FK_SEDE: id(f.sede),
    FK_JORNADA: id(f.jornada),
    FK_GRUPO: null,
    FK_GRADO: id(f.grado),
    FK_ESTADO: id(f.estado),
    // YO y SIN_PROFESIONAL son palabras clave; un número es el funcionario a cargo.
    PROFESIONAL: f.profesional === PROFESIONAL_YO || f.profesional === PROFESIONAL_SIN ? f.profesional : null,
    FK_PROFESIONAL_CARGO: /^\d+$/.test(f.profesional) ? Number(f.profesional) : null,
    CONDICION: null,
    CON_PENDIENTES: null,
  }
}

export const fetchGradosFiltroPiar = () =>
  evalCol
    .getRows<{ id: number; nombre: string }>(`${PIAR}/opciones/grados-filtro`)
    .then((r): Opcion[] => r.map((g) => ({ value: String(g.id), label: g.nombre })))

/** `GET /piar/opciones/grados-filtro`: grados de los PIAR visibles. */
export function useGradosFiltroQuery() {
  return useQuery({
    queryKey: piarKeys.gradosFiltro(),
    queryFn: fetchGradosFiltroPiar,
    staleTime: 60_000,
  })
}

type PiarListaParams = { search: string; filtros: PiarFiltros; pageIndex: number; pageSize: number; orden?: OrdenServidor }

export const fetchPiarLista = async (params: PiarListaParams) => {
  const rows = await evalCol.postRows<PiarRow>(`${PIAR}/query`, {
    FILTERS: toPiarFilters(params.search, params.filtros),
    ...params.orden,
    PAGEINDEX: params.pageIndex,
    PAGESIZE: params.pageSize,
  })
  const totalCount = rows[0]?.total_count ?? 0
  return { rows, totalCount, pageCount: toPageCount(totalCount, params.pageSize) }
}

export function usePiarListaQuery(params: PiarListaParams, enabled = true) {
  return useQuery({
    enabled,
    queryKey: piarKeys.lista(params),
    queryFn: () => fetchPiarLista(params),
    placeholderData: keepPreviousData,
  })
}

export const fetchSinPiar = (sede: string, jornada: string) => {
  const q = new URLSearchParams()
  if (sede) q.set("FK_SEDE", sede)
  if (jornada) q.set("FK_JORNADA", jornada)
  const qs = q.toString()
  return evalCol.getRows<SinPiarRow>(`${PIAR}/aviso-sin-piar${qs ? `?${qs}` : ""}`)
}

export function useSinPiarQuery(sede = "", jornada = "", enabled = true) {
  return useQuery({
    enabled,
    queryKey: piarKeys.aviso(sede, jornada),
    queryFn: () => fetchSinPiar(sede, jornada),
    staleTime: 60_000,
  })
}

/** Selector de NUE.1: incluye a quien no tiene condición; el backend limita a 50 por búsqueda. */
export function useMatriculasDisponiblesQuery(search: string) {
  return useQuery({
    queryKey: ["piar", "matriculas", search],
    queryFn: () => evalCol.getRows<MatriculaDisponible>(`${PIAR}/matriculas-disponibles${search ? `?SEARCH=${encodeURIComponent(search)}` : ""}`),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

/** Las funciones que devuelven JSONB llegan como `{ resultado }` en una sola fila. */
export const piarQueryOptions = (piarId: number) => ({
  queryKey: piarKeys.detalle(piarId),
  queryFn: () => evalCol.getRow<{ resultado: PiarDetalle }>(`${PIAR}/${piarId}`).then((r) => r.resultado),
})

export function usePiarQuery(piarId: number) {
  return useQuery(piarQueryOptions(piarId))
}

export function usePiarQueryOpcional(piarId: number | null) {
  return useQuery({ ...piarQueryOptions(piarId as number), enabled: piarId != null })
}

export const fetchPiarHistorial = (piarId: number) =>
  evalCol.getRow<{ resultado: PiarHistorial }>(`${PIAR}/${piarId}/historial`).then((r) => r.resultado)

export function usePiarHistorialQuery(piarId: number) {
  return useQuery({
    queryKey: piarKeys.historial(piarId),
    queryFn: () => fetchPiarHistorial(piarId),
  })
}

export function useAsignaturasPiarQuery(piarId: number, enabled = true) {
  return useQuery({
    queryKey: piarKeys.opciones(piarId, "asignaturas"),
    queryFn: () => evalCol.getRows<AsignaturaOpcion>(`${PIAR}/${piarId}/opciones/asignaturas`),
    enabled,
  })
}

export function usePeriodosPiarQuery(piarId: number, ajuste: number | undefined) {
  return useQuery({
    queryKey: piarKeys.opciones(piarId, "periodos", ajuste),
    queryFn: () =>
      evalCol
        .getRows<PeriodoEvaluacionOpcion>(`${PIAR}/${piarId}/opciones/periodos-evaluacion?AJUSTE=${ajuste}`)
        // Por número del período («Período 2» antes que «Período 10»).
        .then((r) => [...r].sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { numeric: true }))),
    enabled: ajuste != null,
  })
}

export function useParticipantesOpcionQuery(piarId: number, enabled: boolean) {
  return useQuery({
    queryKey: piarKeys.opciones(piarId, "participantes"),
    queryFn: () => evalCol.getRows<ParticipanteOpcion>(`${PIAR}/${piarId}/opciones/participantes`),
    enabled,
  })
}

/**
 * ASG.1: funcionarios con el rol de orientación en la sede y jornada del estudiante. El endpoint no
 * busca ni pagina: el texto tecleado se aplica aquí sobre la lista que devuelve.
 */
export function useFuncionariosCargoQuery(matricula: number | null, search: string) {
  return useQuery({
    queryKey: piarKeys.funcionariosCargo(matricula ?? 0, ""),
    queryFn: () =>
      evalCol.getRows<FuncionarioOpcion>(`${PROFESIONAL_CARGO}/opciones/funcionarios?FK_MATRICULA=${matricula}`),
    enabled: matricula != null,
    staleTime: 30_000,
    select: (rows) => {
      const q = search.trim().toLowerCase()
      return (q ? rows.filter((f) => f.nombre.toLowerCase().includes(q)) : rows).map((f): Opcion => ({ value: String(f.id), label: f.nombre }))
    },
  })
}

/** FIC.8: tabla de versiones de cada ajuste con más de una versión o una pendiente de acuerdo. */
export function useAjustesVersionesQuery(piarId: number, enabled: boolean) {
  return useQuery({
    enabled,
    queryKey: piarKeys.versiones(piarId),
    queryFn: () => evalCol.getRow<{ ajustes: AjusteVersiones[] }>(`${PIAR}/${piarId}/ajustes/versiones`).then((r) => r.ajustes ?? []),
  })
}

/** FIC.7: ajuste escalado con sus atenciones. */
export function useEscalamientoQuery(ajusteId: number) {
  return useQuery({
    queryKey: piarKeys.escalamiento(ajusteId),
    queryFn: () => evalCol.getRow<{ escalamiento: Escalamiento }>(`${PIAR}/ajustes/${ajusteId}/escalamiento`).then((r) => r.escalamiento),
  })
}

/** AJU.7: selector Responsable (funcionarios del establecimiento del PIAR). */
export function useEscalamientoFuncionariosQuery(ajusteId: number, enabled: boolean) {
  return useQuery({
    enabled,
    queryKey: piarKeys.escalamientoFuncionarios(ajusteId),
    queryFn: () =>
      evalCol
        .getRows<FuncionarioOpcion>(`${PIAR}/ajustes/${ajusteId}/escalamiento/opciones/funcionarios`)
        .then((r): Opcion[] => r.map((f) => ({ value: String(f.id), label: f.nombre }))),
    staleTime: 30_000,
  })
}

const conBuscar = (buscar: string) => (buscar.trim() ? `?BUSCAR=${encodeURIComponent(buscar.trim())}` : "")

/** ASG.2: estudiantes con condición sin profesional a cargo, en sedes y jornadas que sí tienen uno. */
export function useAvisoSinProfesionalQuery(buscar: string, enabled: boolean) {
  return useQuery({
    enabled,
    queryKey: piarKeys.avisoSinProfesional(buscar),
    queryFn: () => evalCol.getRows<AvisoSedeRow>(`${PROFESIONAL_CARGO}/sin-profesional${conBuscar(buscar)}`),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  })
}

/** LIS.4: estudiantes sin PIAR en sedes y jornadas sin Profesional de orientación activo. */
export function useAvisoSedeSinResponsableQuery(buscar: string, enabled: boolean) {
  return useQuery({
    enabled,
    queryKey: piarKeys.avisoSedeSinResponsable(buscar),
    queryFn: () => evalCol.getRows<AvisoSedeRow>(`${PIAR}/aviso-sede-sin-responsable${conBuscar(buscar)}`),
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  })
}

/** Al pasar sobre una fila: la ficha abre sin esperar. */
export function usePrefetchPiar() {
  const queryClient = useQueryClient()
  return (piarId: number) => queryClient.prefetchQuery({ ...piarQueryOptions(piarId), staleTime: 30_000 })
}
