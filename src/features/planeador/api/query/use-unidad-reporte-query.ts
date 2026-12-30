import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { planeadorKeys } from "@/features/planeador/api/query-keys"

/**
 * `GET /planeador/unidades/:id/reporte` (`fn_unidad_reporte`): un JSONB con lo que se imprime. Su forma la
 * fija el backend; la vista previa de impresión (fase 3) lo tipa y pinta. Se pide solo al abrir la vista.
 */
export type UnidadReporte = Record<string, unknown>

export interface ReporteRotulos {
  unidad?: string | null
  ejecucion?: string | null
  nivel1?: string | null
  nivel2?: string | null
  area?: string | null
}
export interface ReporteProposito {
  pk: number
  texto: string
  evidencias?: { pk: number; texto: string }[] | null
}
export interface ReporteMaterialApoyo {
  tipo?: string | null
  descripcion?: string | null
  url?: string | null
  fkTarchivo?: number | null
  archivo?: string | null
}
export interface ReporteRubricaNivel {
  etiqueta?: string | null
  descripcion?: string | null
  ponderacion?: number | null
}
export interface ReporteRubricaCriterio {
  nombre?: string | null
  descripcion?: string | null
  niveles?: ReporteRubricaNivel[] | null
}
export interface ReporteAdaptacion {
  tipo?: string | null
  descripcion?: string | null
  aplicaA?: string | null
  nombrePlantilla?: string | null
  url?: string | null
  fkTarchivo?: number | null
}
export interface ReporteFicha {
  contexto?: {
    grupo?: string | null
    grado?: string | null
    area?: string | null
    unidad?: string | null
    estudiantesGrupo?: number | null
    formativa?: boolean | null
  } | null
  identificacion?: {
    tipo?: string | null
    jerarquia?: string | null
    descripcion?: string | null
    propositos?: ReporteProposito[] | null
  } | null
  recursos?: { materialRequerido?: string | null; materialesApoyo?: ReporteMaterialApoyo[] | null } | null
  programacion?: {
    fechaInicio?: string | null
    fechaCierre?: string | null
    duracionEstimada?: string | number | null
    semana?: string | number | null
    modalidad?: string | null
  } | null
  evaluacion?: {
    enfoque?: string | null
    tipoEvidencia?: string | null
    requiereArchivo?: boolean | null
    requiereTexto?: boolean | null
    observacionesDocente?: string | null
    instrumento?: string | null
    descripcionInstrumento?: string | null
    peso?: number | null
    puntaje?: number | null
    rubrica?: ReporteRubricaCriterio[] | null
  } | null
  adaptaciones?: ReporteAdaptacion[] | null
}
export interface ReporteCriterioRubrica {
  pk: number
  criterio?: string | null
  nivel?: string | null
  puntaje?: number | null
}
export interface ReporteEjecucionEstudiante {
  pkTmatricula?: number | null
  estudiante?: string | null
  estadoResultado?: string | null
  nota?: number | null
  notaHomologada?: number | string | null
  valoracion?: string | null
  formato?: string | null
  /** Lista de cotejo: ítems cumplidos y total de la lista; `null` sin captura. */
  itemsCumplidos?: number | null
  itemsTotal?: number | null
  /** Rúbrica: todos los criterios, con el nivel elegido; `null` sin captura. */
  criteriosRubrica?: ReporteCriterioRubrica[] | null
  observacion?: string | null
  momento?: string | null
  enlace?: string | null
  evidencias?: { fkTarchivo?: number | null; nombre?: string | null; fecha?: string | null; observacion?: string | null }[] | null
}
export interface ReporteEjecucion {
  estado?: string | null
  registrados?: number | null
  totalGrupo?: number | null
  estudiantes?: ReporteEjecucionEstudiante[] | null
}

export function useUnidadReporteQuery(unidadId: number | undefined, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: planeadorKeys.unidad.reporte(unidadId ?? "none"),
    queryFn: async (): Promise<UnidadReporte | null> => {
      const [row] = await evalCol.getRows<Record<string, unknown>>(`/planeador/unidades/${unidadId}/reporte`)
      if (!row) return null
      // El motor envuelve el JSONB en `{ fn_unidad_reporte: {...} }`; se desenvuelve si viene así.
      const envuelto = row.reporte ?? row.fn_unidad_reporte
      return (envuelto && typeof envuelto === "object" ? envuelto : row) as UnidadReporte
    },
    enabled: enabled && unidadId !== undefined,
    staleTime: 0,
  })
}
