import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { estudiantesMeta } from "@/lib/offline/query-meta"

import { informesKeys } from "@/features/academic-management/reports/api/query-keys"
import type {
  FilaFormativa,
  FormativoParams,
} from "@/features/academic-management/reports/api/types/formativo"

interface FilaFormativaRow {
  fk_tmatricula: number
  estudiante: string
  documento: string | null
  fk_tperiodo_evaluacion: number
  periodo_nombre: string
  estado_periodo: string
  evidencias_periodo: number | null
  ultima_actualizacion_periodo: string | null
  fk_tasignatura: number | null
  asignatura: string | null
  fk_tunidad: number | null
  unidad: string | null
  fk_tactividad: number | null
  actividad: string | null
  observacion: string | null
  momento: string | null
  momento_nombre: string | null
  evidencias: number | null
  archivos: number[] | null
  enlace?: string | null
  actualizado_en: string | null
  estado_matricula: string | null
  estado_observacion: string | null
  estado_observacion_asignatura: string | null
}

function toFila(row: FilaFormativaRow): FilaFormativa {
  return {
    matriculaId: row.fk_tmatricula,
    estudiante: row.estudiante,
    documento: row.documento,
    periodoId: row.fk_tperiodo_evaluacion,
    periodoNombre: row.periodo_nombre,
    estadoPeriodo: row.estado_periodo,
    evidenciasPeriodo: Number(row.evidencias_periodo ?? 0),
    ultimaActualizacionPeriodo: row.ultima_actualizacion_periodo,
    asignaturaId: row.fk_tasignatura,
    asignatura: row.asignatura,
    unidadId: row.fk_tunidad,
    unidad: row.unidad,
    actividadId: row.fk_tactividad,
    actividad: row.actividad,
    observacion: row.observacion,
    momento: row.momento,
    momentoNombre: row.momento_nombre,
    evidencias: Number(row.evidencias ?? 0),
    archivos: row.archivos ?? [],
    enlace: row.enlace?.trim() || null,
    actualizadoEn: row.actualizado_en,
    estadoMatricula: row.estado_matricula?.trim() || null,
    estadoObservacion: row.estado_observacion,
    estadoObservacionAsignatura: row.estado_observacion_asignatura,
  }
}

export async function fetchInformeFormativo(params: FormativoParams): Promise<FilaFormativa[]> {
  const rows = await evalCol.postRows<FilaFormativaRow>("/informes/formativo", {
    FK_TGRUPO: params.grupoId,
    PERIODOS: params.periodos,
    SEARCH: params.search?.trim() || null,
  })
  return rows.map(toFila)
}

/** `POST /informes/formativo`: una fila por estudiante × período × actividad; se agrupa en `utils/agrupar-formativo`. */
export function useInformeFormativoQuery(params: FormativoParams | null) {
  return useQuery({
    meta: estudiantesMeta(),
    queryKey: params ? informesKeys.formativoListado(params) : informesKeys.formativoListado({}),
    queryFn: () => fetchInformeFormativo(params!),
    enabled: params !== null && params.periodos.length > 0,
    staleTime: 1000 * 10,
  })
}
