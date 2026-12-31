// Ids del DOM de cada campo del formulario de configuración (para enfocar el primero con error).
export const FIELD_IDS = {
  name: "curricular-reference-name",
  educationLevels: "curricular-reference-education-level",
  description: "curricular-reference-description",
  pedagogicalApproach: "curricular-reference-approach",
  evaluationType: "curricular-reference-evaluation-type",
  level1: "curricular-reference-level1",
  level2: "curricular-reference-level2",
  areas: "curricular-reference-areas",
  areaLabel: "curricular-reference-area-label",
  instrument: "curricular-reference-instrument",
  executionLabel: "curricular-reference-execution-label",
  instrumentDescription: "curricular-reference-instrument-description",
  regulation: "curricular-reference-regulation",
  active: "curricular-reference-status",
} as const

export type ReferenceFieldKey = keyof typeof FIELD_IDS

// Orden visual del formulario: el primer error en este orden es el que recibe el foco.
const FIELD_ORDER = Object.keys(FIELD_IDS) as ReferenceFieldKey[]

export function focusFirstError(errors: Record<string, string>) {
  const first = FIELD_ORDER.find((key) => errors[key])
  if (!first) return
  // Espera al render del error: el campo puede estar fuera de la vista dentro del scroll del diálogo.
  requestAnimationFrame(() => {
    const element = document.getElementById(FIELD_IDS[first])
    element?.scrollIntoView({ block: "center" })
    element?.focus()
  })
}

const normalize = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

// Mensajes del backend (22023 INVALID_VALUE y 23505 DUPLICATE) → campo. El texto empieza por el nombre del campo.
const BACKEND_FIELD_PATTERNS: [RegExp, ReferenceFieldKey][] = [
  [/cualitativa|formativo|tipo de evaluacion/, "evaluationType"],
  [/^enfoque/, "pedagogicalApproach"],
  [/nombre del referente/, "name"],
  [/^descripcion/, "description"],
  [/^rotulo de nivel 1/, "level1"],
  [/^rotulo de nivel 2/, "level2"],
  [/^rotulo de area/, "areaLabel"],
  [/^rotulo de secuencia/, "instrument"],
  [/^informacion adicional/, "instrumentDescription"],
  [/^rotulo de ejecucion/, "executionLabel"],
  [/^normatividad/, "regulation"],
  [/^no se (puede|pueden) (agregar|quitar)( el)? areas? o dimension/, "areas"],
  [/nivel educativo|nivel(es)? educativo/, "educationLevels"],
]

/** Campo al que pertenece un error del backend, o null si no se puede mapear (va al aviso). */
export function backendErrorField(message: string): ReferenceFieldKey | null {
  const text = normalize(message)
  return BACKEND_FIELD_PATTERNS.find(([pattern]) => pattern.test(text))?.[1] ?? null
}
