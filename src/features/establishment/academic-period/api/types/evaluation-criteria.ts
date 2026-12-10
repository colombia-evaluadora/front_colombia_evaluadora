// Criterios de evaluación de un periodo académico. Todos los campos basados
// en TLISTA_VALOR almacenan el FK como string (PK_LISTA_VALOR) — es lo que
// espera `fn_criterio_eval_actualizar` (`:BODY.GRADING_FORMAT AS BIGINT`,
// etc.). El nombre se resuelve en el render del Select vía el `items` prop,
// que mapea FK → label del catálogo. `gradingScale` es opcional porque no
// todas las establecimientos tienen escala creada.
export interface EvaluationCriteria {
  gradingFormat: string
  // Nombre del formato (TLISTA_VALOR.NOMBRE, ej. "De cero a cinco") — a
  // diferencia de `gradingFormat` (el FK, lo que se guarda/manda), esto es
  // lo que necesita `parseGradingRange` para resolver el rango de notas: el
  // FK es un id arbitrario que nunca matchea contra `FORMAT_MAX_BY_NAME`.
  gradingFormatName?: string
  gradingScale?: string
  // Solo lectura: el plan de estudio lo hereda al personalizar; la pestaña ya no lo edita (spec 5.6).
  subjectGradeCriteria?: string
  finalGradeCriteria: string
  // VALOR de CRITERIO_FINAL_PERACA ("1" equitativo, "2" por porcentaje):
  // decide si los períodos de evaluación usan peso (Regla 35).
  finalGradeCriteriaValue?: string
  areaGradeCriteria: string
  studentWithoutGradesPerformance: string
  // Rango numérico dependiente del formato de calificación seleccionado
  // (0-5 / 0-10 / 0-100). V78: pasaron de selects a inputs numéricos.
  maxRecoveryGrade: number
  roundingMode: string
  initialGrade: number
  // Sección 5.6: una escala por nivel o una sola para el período (Regla 50).
  ratingScaleMode: string
  // Ponderar o Usar nota de recuperación; el % solo aplica con Ponderar (Regla 48).
  recoveryMode: string
  recoveryPercentage: number | null
}

// Opción de un select de criterios: `key` es el valor que se guarda/manda,
// `label` el texto visible. Tal como lo entrega el backend.
export interface CriteriaOption {
  key: string
  label: string
}

export type EvaluationCriteriaOptions = Record<
  Exclude<keyof EvaluationCriteria, "gradingScale" | "gradingFormatName" | "finalGradeCriteriaValue" | "recoveryPercentage">,
  CriteriaOption[]
>

export interface MutationResult {
  status: "ok" | "error"
  message: string
}
