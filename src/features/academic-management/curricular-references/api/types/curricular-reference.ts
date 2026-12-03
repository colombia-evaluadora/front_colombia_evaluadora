import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"

export interface CurricularReference {
  id: number
  name: string
  educationLevels: CatalogItem[]
  description: string
  level1: string
  level2: string
  pedagogicalApproach: CatalogItem | null
  evaluationType: CatalogItem | null
  /** "Rótulo de Área": texto libre propio del referente (ROTULO_AREA). */
  areaLabel: string
  areas: CatalogItem[]
  instrument: string
  instrumentDescription: string
  /** "Rótulo de Ejecución" — reemplaza en cascada la etiqueta "Actividad" en el Planeador. */
  executionLabel: string
  regulation: string
  active: boolean
  createdYear: number
  deactivatedYear: number | null
  /** Agregado de los Grados que cada componente de Nivel 1 declaró — de solo
   *  lectura, no se edita desde el Formulario de Configuración. `[]` = "Todos". */
  gradosVinculados: CatalogItem[]
  /** Cantidad de grados vinculados (el listado la trae ya contada). */
  totalGradosVinculados: number
  /** Unidades y actividades que ya cuelgan del referente (solo en el detalle). */
  unitsInUse?: number
  activitiesInUse?: number
  /** Última modificación (solo en el listado). */
  lastModifiedBy?: string | null
  lastModifiedAt?: string | null
}

export type CurricularReferenceDraft = Omit<
  CurricularReference,
  "id" | "createdYear" | "deactivatedYear" | "gradosVinculados" | "totalGradosVinculados" | "unitsInUse" | "activitiesInUse" | "lastModifiedBy" | "lastModifiedAt"
>

export interface CurricularReferencesQueryFilters {
  search?: string
  educationLevels?: string[]
  pedagogicalApproaches?: string[]
  evaluationTypes?: string[]
  active?: string
}

export interface CurricularReferencesQueryRequest {
  filters: CurricularReferencesQueryFilters
  sorting: { id: string; desc: boolean }[]
  pageIndex: number
  pageSize: number
}

export interface CurricularReferencesQueryResponse {
  rows: CurricularReference[]
  pageCount: number
  totalCount: number
}
