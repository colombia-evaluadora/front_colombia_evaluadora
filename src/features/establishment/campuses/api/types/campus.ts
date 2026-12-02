import type { InfluenceArea } from "@/features/establishment/campuses/lib/geo"
import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import type { CampusTic } from "@/features/establishment/campuses/lib/tic"

/**
 * Sede como la usan otros features (permisos de funcionarios, selects):
 * sale de `fn_sed_listar_todos` (`/establecimientos/sedes/opciones`).
 */
export interface Campus {
  id: number
  name: string
  dane: string
  zone: CatalogItem | null
  neighborhood: string
  commune: string
  address: string
  phone: string
  /** Solo en las opciones (`fn_sed_listar_todos`): una sede Inactiva no recibe registros nuevos (Regla 100). */
  status?: CampusStatus
  /** Solo en las opciones: las jornadas que ofrece la sede (Regla 84). */
  workSchedules?: CampusWorkSchedule[]
  /** Solo en las opciones: el establecimiento de la sede. */
  establishmentId?: number
}

/** Activo / Inactivo (`TSEDE.ESTADO`, sso V445.1). Inactivar no borra: la sede deja de recibir registros nuevos. */
export type CampusStatus = "A" | "I"

/** Fila del listado (`fn_sed_listar`, sso V448). */
export interface CampusRow {
  id: number
  consecutive: string
  /** Consecutivo 1: la crea el sistema con el establecimiento y va primero. */
  isPrincipal: boolean
  name: string
  dane: string
  establishmentId: number
  establishmentName: string
  zoneName: string
  /** Nombres de las jornadas de la sede, separados por coma. */
  workSchedules: string
  status: CampusStatus
}

export interface CampusWorkSchedule {
  id: number
  name: string
}

/** Detalle de una sede (`fn_sed_detalle`): lo editable más lo calculado. */
export interface CampusDetail {
  id: number
  establishmentId: number
  establishmentName: string
  consecutive: string
  isPrincipal: boolean
  name: string
  dane: string
  zoneId: number | null
  zoneName: string
  /** En la principal, la zona viene del establecimiento si este es de una sola zona. */
  zoneSynced: boolean
  neighborhood: string
  commune: string
  address: string
  phone: string
  workSchedules: CampusWorkSchedule[]
  status: CampusStatus
  attendsDisability: boolean
  attendsConflictVictims: boolean
  /** "latitud,longitud"; vacío mientras la ubicación esté pendiente (la principal nace así, Regla 85). */
  location: string
  /** Polígono GeoJSON, o `null` si no se dibujó (Regla 89). */
  influenceArea: InfluenceArea | null
}

/** Valores del formulario de la sede (crear y editar). */
export interface CampusFormValues {
  establishmentId: number | null
  consecutive: string
  name: string
  dane: string
  zoneId: number | null
  neighborhood: string
  commune: string
  address: string
  phone: string
  workScheduleIds: number[]
  /** "latitud,longitud" o vacío. */
  location: string
  influenceArea: InfluenceArea | null
  /** Condiciones de la sede y otras plantas físicas: se guardan aparte, después de la sede. */
  conditions: CampusConditions
  /** TIC de la sede (C600 módulo VIII): se guardan aparte, después de las condiciones. */
  tic: CampusTic
}

/**
 * Sí / No de las condiciones: `null` = Sin información (sin valor predeterminado, informe 3.1).
 */
export type YesNoUnknown = boolean | null

/** Claves de los Sí / No de las condiciones de la sede, en el orden del formulario. */
export const CONDITION_YES_NO_KEYS = [
  "accessibleRamps",
  "safeAccess",
  "enclosure",
  "recreationalSpaces",
  "publicLibraries",
  "schoolLibrary",
  "schoolGarden",
  "studentWellbeing",
  "staffWellbeing",
] as const
export type ConditionYesNoKey = (typeof CONDITION_YES_NO_KEYS)[number]

/**
 * Condiciones de la sede (formato de sede del SIMPADE) y otras plantas físicas (C600, preguntas 33 y 34),
 * sso V445.1-V449 (`/establecimientos/sedes/:ID/condiciones`). Todo opcional e informativo.
 */
export type CampusConditions = Record<ConditionYesNoKey, YesNoUnknown> & {
  /** `pk_lista_valor` de ESTADO_INFRAESTRUCTURA. */
  infrastructureStateId: number | null
  /** `pk_lista_valor` marcados de ZONA_RIESGO_SEDE (No aplica no se combina con otra). */
  riskZoneIds: number[]
  /** `pk_lista_valor` marcados de SERVICIO_SEDE. */
  serviceIds: number[]
  /** `pk_lista_valor` marcados de LABORATORIO_SEDE. */
  laboratoryIds: number[]
  /** `pk_lista_valor` marcados de JORNADA_COMPLEMENTARIA. */
  complementarySessionIds: number[]
  /** Direcciones de las otras plantas físicas (solo sector No oficial). */
  physicalPlants: string[]
}

/** Lo que devuelve el GET de condiciones: los valores más si el establecimiento es No oficial. */
export interface CampusConditionsDetail {
  conditions: CampusConditions
  /** Sector No oficial: solo entonces la sede ofrece Otras plantas físicas. */
  nonOfficial: boolean
}

/** Opción liviana para el selector de establecimiento. */
export interface EstablishmentOption {
  id: number
  name: string
  /** Solo en el selector de Nueva sede: sector No oficial (ofrece Otras plantas físicas). */
  nonOfficial?: boolean
  /** Solo en el selector de Nueva sede: el establecimiento registró su página web (TIC, pregunta 62). */
  websiteRegistered?: boolean
}

export interface CampusesQueryFilters {
  /** Nombre o código DANE antiguo. */
  search?: string
  /** PK de los establecimientos. */
  establishments?: number[]
  /** `VALOR` de la lista ZONA. */
  zones?: string[]
  /** `VALOR` de la lista JORNADA. */
  workSchedules?: string[]
  statuses?: CampusStatus[]
}

export interface CampusesQueryRequest {
  filters: CampusesQueryFilters
  sorting: {
    id: string
    desc: boolean
  }[]
  pageIndex: number
  pageSize: number
}

export interface CampusesQueryResponse {
  rows: CampusRow[]
  pageCount: number
  totalCount: number
}

/** Especialidad de la lista general (`TESPECIALIDAD`) con su carácter. */
export interface SpecialtyCatalogItem {
  id: number
  name: string
  characterId: number
  characterName: string
  /** "Otra": la única que lleva nombre propio y puede repetirse. */
  isOther: boolean
}

/** Ítem del catálogo de especialidades de una sede (`TSEDE_ESPECIALIDAD`). */
export interface CampusSpecialty {
  id: number
  characterId: number
  characterName: string
  specialtyId: number
  specialtyName: string
  ownName: string | null
  isOther: boolean
  status: CampusStatus
  /** Qué es la especialidad y qué se aprende en ella. */
  description: string | null
  /** Ferias, visitas, muestras u otras actividades para conocerla. */
  activities: string | null
  /**
   * Especialidad por convenio de adscripción (Regla 115): el establecimiento que recibe. Su nombre y su estado los
   * mantiene el sistema y su ficha es la del destino; desde la sede solo se consulta. `null` en las propias.
   */
  agreement: string | null
}

export interface CampusSpecialtyValues {
  characterId: number | null
  specialtyId: number | null
  ownName: string
  status: CampusStatus
  description: string
  activities: string
}
