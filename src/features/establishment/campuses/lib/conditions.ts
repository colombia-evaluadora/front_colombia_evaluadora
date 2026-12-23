import {
  CONDITION_YES_NO_KEYS,
  type CampusConditions,
} from "@/features/establishment/campuses/api/types/campus"

/** Listas del Anexo A (formato de sede del SIMPADE) de las condiciones de la sede, sso V445.1. */
export const CONDITION_LISTS = {
  infrastructureState: "ESTADO_INFRAESTRUCTURA",
  riskZones: "ZONA_RIESGO_SEDE",
  services: "SERVICIO_SEDE",
  laboratories: "LABORATORIO_SEDE",
  complementarySessions: "JORNADA_COMPLEMENTARIA",
} as const

/**
 * Valores de una lista que no se combinan con los demás: «No aplica» en las zonas de riesgo y NINGUNO en las de
 * TIC («No ha participado», «No tiene acceso a los repositorios»…), sso V446.
 */
export const EXCLUSIVE_VALUES: readonly string[] = ["NO_APLICA", "NINGUNO"]

export const PLANT_ADDRESS_MIN = 8
export const PLANT_ADDRESS_MAX = 150

/** Una sede sin condiciones registradas: todo Sin información, nada marcado y sin plantas. */
export const EMPTY_CONDITIONS: CampusConditions = {
  infrastructureStateId: null,
  accessibleRamps: null,
  safeAccess: null,
  enclosure: null,
  recreationalSpaces: null,
  publicLibraries: null,
  schoolLibrary: null,
  schoolGarden: null,
  studentWellbeing: null,
  staffWellbeing: null,
  riskZoneIds: [],
  serviceIds: [],
  laboratoryIds: [],
  complementarySessionIds: [],
  physicalPlants: [],
}

/** Direcciones como se guardan: sin espacios a los lados y sin filas vacías. */
export const cleanPlants = (plants: string[]) => plants.map((p) => p.trim()).filter(Boolean)

/** Para comparar y guardar: las casillas sin importar el orden de los clics y las plantas limpias. */
function normalize(c: CampusConditions) {
  const sorted = (ids: number[]) => [...ids].sort((a, b) => a - b)
  return {
    ...c,
    riskZoneIds: sorted(c.riskZoneIds),
    serviceIds: sorted(c.serviceIds),
    laboratoryIds: sorted(c.laboratoryIds),
    complementarySessionIds: sorted(c.complementarySessionIds),
    physicalPlants: cleanPlants(c.physicalPlants),
  }
}

export const sameConditions = (a: CampusConditions, b: CampusConditions) =>
  JSON.stringify(normalize(a)) === JSON.stringify(normalize(b))

export const isEmptyConditions = (c: CampusConditions) => sameConditions(c, EMPTY_CONDITIONS)

/**
 * Body de `PUT /establecimientos/sedes/:ID/condiciones` (sso V449): reemplaza todo. Un Sí/No sin tocar se manda
 * No (regla de UI de Sí/No). Sin sector No oficial las plantas van vacías (el SSO las rechaza).
 */
export function toConditionsBody(c: CampusConditions, nonOfficial: boolean) {
  return {
    ESTADO_INFRAESTRUCTURA: c.infrastructureStateId,
    RAMPAS_ACCESIBLES: c.accessibleRamps ?? false,
    ACCESO_SEGURO: c.safeAccess ?? false,
    ENCERRAMIENTO: c.enclosure ?? false,
    ESPACIOS_RECREATIVOS: c.recreationalSpaces ?? false,
    BIBLIOTECAS_PUBLICAS: c.publicLibraries ?? false,
    BIBLIOTECA_ESCOLAR: c.schoolLibrary ?? false,
    HUERTA_ESCOLAR: c.schoolGarden ?? false,
    BIENESTAR_ESTUDIANTIL: c.studentWellbeing ?? false,
    BIENESTAR_DOCENTE: c.staffWellbeing ?? false,
    ZONAS_RIESGO: c.riskZoneIds,
    SERVICIOS: c.serviceIds,
    LABORATORIOS: c.laboratoryIds,
    JORNADAS_COMPLEMENTARIAS: c.complementarySessionIds,
    PLANTAS_FISICAS: nonOfficial ? cleanPlants(c.physicalPlants) : [],
  }
}

/** Fila del GET de condiciones (sso V447, `fn_sed_condiciones_interno`). */
export interface CampusConditionsRow {
  fk_tlv_estado_infraestructura: number | null
  rampas_accesibles: boolean | null
  acceso_seguro: boolean | null
  encerramiento: boolean | null
  espacios_recreativos: boolean | null
  bibliotecas_publicas: boolean | null
  biblioteca_escolar: boolean | null
  huerta_escolar: boolean | null
  bienestar_estudiantil: boolean | null
  bienestar_docente: boolean | null
  zonas_riesgo: number[] | null
  servicios: number[] | null
  laboratorios: number[] | null
  jornadas_complementarias: number[] | null
  plantas_fisicas: string[] | null
  no_oficial: boolean | null
}

const ids = (values: (number | string)[] | null | undefined) => (values ?? []).map(Number)

export function toCampusConditions(row: CampusConditionsRow | null | undefined): CampusConditions {
  if (!row) return EMPTY_CONDITIONS
  return {
    infrastructureStateId:
      row.fk_tlv_estado_infraestructura != null ? Number(row.fk_tlv_estado_infraestructura) : null,
    accessibleRamps: row.rampas_accesibles ?? null,
    safeAccess: row.acceso_seguro ?? null,
    enclosure: row.encerramiento ?? null,
    recreationalSpaces: row.espacios_recreativos ?? null,
    publicLibraries: row.bibliotecas_publicas ?? null,
    schoolLibrary: row.biblioteca_escolar ?? null,
    schoolGarden: row.huerta_escolar ?? null,
    studentWellbeing: row.bienestar_estudiantil ?? null,
    staffWellbeing: row.bienestar_docente ?? null,
    riskZoneIds: ids(row.zonas_riesgo),
    serviceIds: ids(row.servicios),
    laboratoryIds: ids(row.laboratorios),
    complementarySessionIds: ids(row.jornadas_complementarias),
    physicalPlants: row.plantas_fisicas ?? [],
  }
}

/**
 * Marcar o desmarcar una casilla de una lista con un valor exclusivo: marcar el exclusivo deja solo ese;
 * marcar otro quita el exclusivo. `orden` es el orden de la lista, para que el valor no dependa de los clics.
 */
export function toggleExclusive(
  selected: number[],
  id: number,
  checked: boolean,
  orden: number[],
  exclusiveId: number | null,
): number[] {
  let next = new Set(selected)
  if (!checked) next.delete(id)
  else if (id === exclusiveId) next = new Set([id])
  else {
    next.add(id)
    if (exclusiveId != null) next.delete(exclusiveId)
  }
  return orden.filter((o) => next.has(o))
}

/** Nombres de los Sí / No, para el formulario y el detalle. */
export const YES_NO_LABELS: Record<(typeof CONDITION_YES_NO_KEYS)[number], string> = {
  // Rótulo largo: el de la mayoría de pantallas del prototipo (E.2.AGR.1, AGR.3b, PRI.2, PRI.3).
  accessibleRamps: "Rampas accesibles para personas con discapacidad",
  safeAccess: "Acceso seguro a la sede",
  enclosure: "Encerramiento",
  recreationalSpaces: "Espacios recreativos cerca de la sede",
  publicLibraries: "Bibliotecas públicas cerca de la sede",
  schoolLibrary: "Biblioteca escolar",
  schoolGarden: "Huerta escolar",
  studentWellbeing: "Bienestar estudiantil",
  staffWellbeing: "Bienestar docente y administrativo",
}

/** Un Sí / No en el detalle; Sin información queda vacío (la ficha muestra «—»). */
export const siNoTexto = (value: boolean | null) => (value === true ? "Sí" : value === false ? "No" : "")
