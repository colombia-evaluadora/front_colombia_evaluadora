export interface CurricularStatement {
  id: number
  curricularReferenceId: number
  areaId: number | null
  /** `fk_tlv_grado`, fijo desde la creación (Regla 11). `null` = todos los grados. */
  gradeId: number | null
  /** Nombre del grado (para el contexto del modal). */
  gradeName?: string | null
  text: string
  active: boolean
  /** Número de la tarjeta: lo calcula el backend sin contar la búsqueda. */
  number?: number
  /** Evidencias del enunciado (para el aviso de eliminar). */
  evidenceCount?: number
  /** Unidades que ya lo citan: con usos solo se puede inactivar. */
  usosUnidades?: number
  /** `false` si ya se usó: el backend no admite el borrado físico. */
  canDelete?: boolean
}

export type CurricularStatementDraft = Omit<
  CurricularStatement,
  "id" | "number" | "evidenceCount" | "usosUnidades" | "canDelete" | "gradeName"
>

export interface CurricularEvidence {
  id: number
  statementId: number
  /** Número de orden dentro del enunciado (columna #). */
  number?: number
  text: string
  active: boolean
  /** Actividades que ya la citan. */
  usosActividades?: number
  /** `false` si ya se usó: el backend no admite el borrado físico. */
  canDelete?: boolean
}

export type CurricularEvidenceDraft = Omit<CurricularEvidence, "id" | "number" | "usosActividades" | "canDelete">
