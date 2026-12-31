import type { AxiosRequestConfig } from "axios"

import { api } from "@/lib/api-client"
import { apiPath } from "@/lib/api-routes"
import { env } from "@/config/env"

import type {
  CurricularReference,
  CurricularReferenceDraft,
} from "@/features/academic-management/curricular-references/api/types/curricular-reference"

export interface CurricularReferenceMutationResult {
  status?: "ok" | "error"
  message?: string
  curricularReference?: CurricularReference
}


// Vacío opcional = null. Sin vigencia (ANIO_*): no está en la spec y el backend usa el año en curso.
const orNull = (text: string) => (text.trim() === "" ? null : text.trim())

// Al editar, "" guarda NULL; null o ausente no toca el campo (contrato del PATCH).
function toRealPayload(values: CurricularReferenceDraft, editing = false) {
  const optional = editing ? (text: string) => text.trim() : orNull
  return {
    NOMBRE: values.name.trim(),
    DESCRIPCION: optional(values.description),
    NIVELES_IDS: values.educationLevels.map((level) => level.id),
    ENFOQUE_PEDAGOGICO: values.pedagogicalApproach?.id ?? null,
    TIPO_EVALUACION: values.evaluationType?.id ?? null,
    ROTULO_AREA: values.areaLabel.trim(),
    INSTRUMENTO: values.instrument.trim(),
    INSTRUMENTO_INFO: optional(values.instrumentDescription),
    ROTULO_EJECUCION: values.executionLabel.trim(),
    NORMATIVIDAD: optional(values.regulation),
    NIVEL_1_ETIQUETA: values.level1.trim(),
    NIVEL_2_ETIQUETA: values.level2.trim(),
    ESTADO: values.active ? "A" : "I",
    AREAS_IDS: values.areas.map((area) => area.id),
  }
}

// El POST real devuelve una fila con el pk creado; el mock, el referente.
export function createdReferenceId(result: CurricularReferenceMutationResult): number | undefined {
  const row = (result as { rows?: { pk_referente_curricular_creado?: number }[] }).rows?.[0]
  return row?.pk_referente_curricular_creado ?? result.curricularReference?.id
}

export function create(values: CurricularReferenceDraft): Promise<CurricularReferenceMutationResult> {
  const url = apiPath("/academic-management/curricular-references", "/referentes-curriculares")
  return api.post(url, env.ENABLE_API_MOCKING ? values : toRealPayload(values))
}

/** Solo los campos que cambiaron: así no se pisa lo que otra sesión guardó en los demás. */
export function changedPayload(values: CurricularReferenceDraft, initial: CurricularReferenceDraft) {
  const antes: Record<string, unknown> = toRealPayload(initial, true)
  return Object.fromEntries(
    Object.entries(toRealPayload(values, true)).filter(
      ([campo, valor]) => JSON.stringify(valor) !== JSON.stringify(antes[campo]),
    ),
  )
}

export function update(
  id: number,
  values: CurricularReferenceDraft,
  /** Valores al abrir el formulario. */
  initial?: CurricularReferenceDraft,
  req?: AxiosRequestConfig,
): Promise<CurricularReferenceMutationResult> {
  const url = apiPath(`/academic-management/curricular-references/${id}`, `/referentes-curriculares/${id}`)
  if (env.ENABLE_API_MOCKING) {
    return api.put(url, values, req)
  }
  const body = initial ? changedPayload(values, initial) : toRealPayload(values, true)
  // Solo cambiaron espacios en las orillas: no hay nada que guardar.
  if (Object.keys(body).length === 0) return Promise.resolve({ status: "ok" })
  return api.patch(url, body, req)
}
