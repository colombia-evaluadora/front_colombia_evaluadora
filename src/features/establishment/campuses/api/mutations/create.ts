import { getErrorMessage } from "@/lib/api-client"
import { evalCol } from "@/lib/eval-col-client"

import type { CampusConditions, CampusFormValues } from "@/features/establishment/campuses/api/types/campus"
import {
  isEmptyConditions,
  sameConditions,
  toConditionsBody,
} from "@/features/establishment/campuses/lib/conditions"
import { sameInfluenceArea, type InfluenceArea } from "@/features/establishment/campuses/lib/geo"
import { isEmptyTic, sameTic, toTicJson, type CampusTic } from "@/features/establishment/campuses/lib/tic"

/**
 * Body de `POST` / `PATCH /establecimientos/sedes` (sso V449). El validador de
 * placeholders rechaza cualquier hoja no declarada, así que se arma a mano:
 * `zone` va como id y `comune` conserva el typo del backend.
 */
function toBody(values: CampusFormValues) {
  return {
    name: values.name.trim(),
    dane: values.dane.trim(),
    zone: values.zoneId,
    consecutive: values.consecutive.trim(),
    neighborhood: values.neighborhood.trim(),
    comune: values.commune.trim(),
    address: values.address.trim(),
    phone: values.phone.trim(),
    workSchedules: values.workScheduleIds,
    // "latitud,longitud"; vacía no cambia la guardada (es obligatoria).
    georeference: values.location.trim() || null,
  }
}

/**
 * El área viaja como texto GeoJSON (`BODY.INFLUENCEAREA` es JSONB, como los
 * campos JSONB del planeador). `"null"` la quita; sin la clave, no cambia.
 */
function influenceAreaBody(area: InfluenceArea | null, original: InfluenceArea | null | undefined) {
  if (original !== undefined && sameInfluenceArea(area, original)) return {}
  if (!area) return original ? { influenceArea: "null" } : {}
  return { influenceArea: JSON.stringify(area) }
}

/**
 * Condiciones de la sede y otras plantas físicas (`PUT /establecimientos/sedes/:ID/condiciones`, sso V449):
 * van aparte, después de crear o modificar la sede, y reemplazan todo.
 */
export async function saveCampusConditions(campusId: number, conditions: CampusConditions, nonOfficial: boolean) {
  await evalCol.putRow(`/establecimientos/sedes/${campusId}/condiciones`, toConditionsBody(conditions, nonOfficial))
}

export interface CreateCampusInput {
  values: CampusFormValues
  /** Sector No oficial del establecimiento elegido: solo entonces se guardan las otras plantas físicas. */
  nonOfficial: boolean
}

/**
 * TIC de la sede (`PUT /establecimientos/sedes/:ID/tic`, sso V449): el JSON del formulario como texto
 * (`BODY.TIC` es JSONB, como `INFLUENCEAREA`), después de las condiciones; reemplaza todo.
 */
export async function saveCampusTic(campusId: number, tic: CampusTic) {
  await evalCol.putRow(`/establecimientos/sedes/${campusId}/tic`, { TIC: JSON.stringify(toTicJson(tic)) })
}

export interface CreateCampusResult {
  id: number
  /**
   * La sede ya quedó creada aunque sus condiciones o sus TIC fallen: el error se informa sin repetir el alta
   * (si no, volver a Guardar crearía otra sede). Ya viene armado: «sus condiciones: <mensaje>».
   */
  conditionsError: string | null
}

/** Crea una sede anexa: el establecimiento solo viaja en el alta (después solo lo cambia Mover). */
export async function createCampus({ values, nonOfficial }: CreateCampusInput): Promise<CreateCampusResult> {
  const row = await evalCol.postRow<{ pk_sede_creada: number }>("/establecimientos/sedes", {
    ...toBody(values),
    ...influenceAreaBody(values.influenceArea, null),
    establishmentId: values.establishmentId,
  })
  const id = Number(row.pk_sede_creada)
  try {
    if (!isEmptyConditions(values.conditions)) await saveCampusConditions(id, values.conditions, nonOfficial)
  } catch (error) {
    return { id, conditionsError: `sus condiciones: ${getErrorMessage(error)}` }
  }
  try {
    if (!isEmptyTic(values.tic)) await saveCampusTic(id, values.tic)
  } catch (error) {
    return { id, conditionsError: `sus TIC: ${getErrorMessage(error)}` }
  }
  return { id, conditionsError: null }
}

export interface UpdateCampusInput {
  campusId: number
  values: CampusFormValues
  /** En la principal, nombre, DANE, domicilio y consecutivo vienen del establecimiento: no se mandan. */
  isPrincipal: boolean
  /**
   * Mover a otro establecimiento (Regla 75, solo Superadministrador): el mismo
   * PATCH lleva el destino y el SSO lo aplica en la misma transacción.
   */
  moveTo?: number | null
  /** El área guardada: solo se manda si cambió. */
  originalInfluenceArea?: InfluenceArea | null
  /** Las condiciones guardadas: solo se mandan si cambiaron. */
  originalConditions: CampusConditions
  /** Las TIC guardadas: solo se mandan si cambiaron. */
  originalTic: CampusTic
  /** Sector No oficial: solo entonces se guardan las otras plantas físicas. */
  nonOfficial: boolean
}

export async function updateCampus({
  campusId,
  values,
  isPrincipal,
  moveTo,
  originalInfluenceArea,
  originalConditions,
  originalTic,
  nonOfficial,
}: UpdateCampusInput): Promise<number> {
  const id = await patchCampus({ campusId, values, isPrincipal, moveTo, originalInfluenceArea })
  if (!sameConditions(values.conditions, originalConditions)) {
    try {
      await saveCampusConditions(campusId, values.conditions, nonOfficial)
    } catch (error) {
      throw new Error(`Se guardaron los datos de la sede, pero no sus condiciones: ${getErrorMessage(error)}`)
    }
  }
  if (!sameTic(values.tic, originalTic)) {
    try {
      await saveCampusTic(campusId, values.tic)
    } catch (error) {
      throw new Error(`Se guardaron los datos de la sede, pero no sus TIC: ${getErrorMessage(error)}`)
    }
  }
  return id
}

async function patchCampus({
  campusId,
  values,
  isPrincipal,
  moveTo,
  originalInfluenceArea,
}: Omit<UpdateCampusInput, "originalConditions" | "originalTic" | "nonOfficial">): Promise<number> {
  const body = toBody(values)
  const area = influenceAreaBody(values.influenceArea, originalInfluenceArea)
  // Ubicación y área se editan como en cualquier sede, también en la principal (Regla 85).
  const payload = isPrincipal
    ? { zone: body.zone, workSchedules: body.workSchedules, georeference: body.georeference, ...area }
    : moveTo != null
      ? { ...body, ...area, establishmentId: moveTo }
      : { ...body, ...area }
  const row = await evalCol.patchRow<{ pk_sede_actualizada: number }>(`/establecimientos/sedes/${campusId}`, payload)
  return Number(row.pk_sede_actualizada)
}
