import type { CurricularReferenceImpact } from "@/features/academic-management/curricular-references/api/query/fetch-impact"
import type { CurricularReferenceDraft } from "@/features/academic-management/curricular-references/api/types/curricular-reference"
import { contarRotulo, pluralizarRotulo } from "@/features/academic-management/curricular-references/utils/plural-label"
import { terminacionRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { esEnfoqueFormativo } from "@/features/academic-management/curricular-references/utils/catalogs"


export type HighImpactField =
  | "pedagogicalApproach"
  | "evaluationType"
  | "contentLabels"
  | "instrument"
  | "executionLabel"
  | "subjectLabel"
  | "educationLevels"
  | "areas"
  | "status"

export interface HighImpactAlert {
  field: HighImpactField
  /** "block" impide guardar; "confirm" exige la casilla. */
  kind: "confirm" | "block"
  title: string
  message: string
  /** El botón de confirmar va en rojo: se pierde acceso a algo. */
  destructive?: boolean
  /** Texto del botón de confirmar de este modal (si es el único). */
  confirmLabel?: string
}

/** Ítems que estaban al inicio y ya no están. */
export function getRemovedItems<T extends { id: number }>(initial: T[], next: T[]): T[] {
  const nextIds = new Set(next.map((item) => item.id))
  return initial.filter((item) => !nextIds.has(item.id))
}

/** Campos de alto impacto que cambiaron respecto a lo guardado. */
export function getChangedHighImpactFields(
  initial: CurricularReferenceDraft,
  next: CurricularReferenceDraft,
): HighImpactField[] {
  const fields: HighImpactField[] = []
  const approachChanged = initial.pedagogicalApproach?.id !== next.pedagogicalApproach?.id
  if (approachChanged) fields.push("pedagogicalApproach")
  // Si cambió el enfoque, el tipo va dentro de ese modal (Regla 2).
  if (!approachChanged && initial.evaluationType?.id !== next.evaluationType?.id) fields.push("evaluationType")
  if (initial.level1.trim() !== next.level1.trim() || initial.level2.trim() !== next.level2.trim()) {
    fields.push("contentLabels")
  }
  if (initial.instrument.trim() !== next.instrument.trim()) fields.push("instrument")
  if (initial.executionLabel.trim() !== next.executionLabel.trim()) fields.push("executionLabel")
  if (initial.areaLabel.trim() !== next.areaLabel.trim()) fields.push("subjectLabel")
  // Agregar niveles o áreas no tiene impacto; solo retirarlos.
  if (getRemovedItems(initial.educationLevels, next.educationLevels).length > 0) fields.push("educationLevels")
  if (getRemovedItems(initial.areas, next.areas).length > 0) fields.push("areas")
  if (initial.active && !next.active) fields.push("status")
  return fields
}

function evaluationTypeMessage(
  next: CurricularReferenceDraft,
  impact: CurricularReferenceImpact,
  executionLabel: string,
) {
  const graded = impact.gradedActivities > 0 ? ` (${impact.gradedActivities} con calificaciones registradas)` : ""
  return (
    `El tipo de evaluación pasa a "${next.evaluationType?.name ?? ""}" y afecta ` +
    `${contarRotulo(impact.activities, executionLabel)}${graded}. ` +
    "Las calificaciones existentes no se convierten a la nueva escala: se conservan como histórico" +
    (esEnfoqueFormativo(next.pedagogicalApproach) ? " y se ven en solo lectura." : ".")
  )
}

function names(items: { name: string }[]) {
  return items.map((item) => item.name).join(", ")
}

/** «2 unidades temáticas, 1 actividad y 3 DBA»: solo lo que tiene registros. */
function contenido(partes: [number, string][]) {
  const textos = partes.filter(([cantidad]) => cantidad > 0).map(([cantidad, rotulo]) => contarRotulo(cantidad, rotulo))
  return textos.length < 2 ? textos.join("") : `${textos.slice(0, -1).join(", ")} y ${textos.at(-1)}`
}

/** Artículo plural y terminación que concuerdan con el rótulo. */
function concordancia(rotulo: string) {
  const o = terminacionRotulo(rotulo)
  return { o, los: o === "o" ? "los" : "las" }
}

function renombrado(cantidad: number, initialLabel: string, nextLabel: string) {
  const uno = cantidad === 1
  return (
    `Cambiará el nombre en ${contarRotulo(cantidad, initialLabel)} ` +
    `${uno ? "existente: pasará" : "existentes: pasarán"} a llamarse ${nextLabel.trim()}`
  )
}

function buildAlert(
  field: HighImpactField,
  initial: CurricularReferenceDraft,
  next: CurricularReferenceDraft,
  impact: CurricularReferenceImpact,
): HighImpactAlert | null {
  const units = contarRotulo(impact.units, initial.instrument)
  const activities = contarRotulo(impact.activities, initial.executionLabel)
  const hasUse = impact.units + impact.activities > 0

  switch (field) {
    case "pedagogicalApproach": {
      if (!hasUse) return null
      const typeChanged = initial.evaluationType?.id !== next.evaluationType?.id
      const sequences = pluralizarRotulo(initial.instrument)
      const executions = pluralizarRotulo(initial.executionLabel)
      const ejecucion = concordancia(initial.executionLabel)
      const secuencia = concordancia(initial.instrument)
      const formativo = esEnfoqueFormativo(next.pedagogicalApproach)
      return {
        field,
        kind: "confirm",
        // Rojo: con Formativo se pierde el acceso a los instrumentos.
        destructive: formativo,
        title: "Cambio de Enfoque Pedagógico",
        confirmLabel: next.pedagogicalApproach?.name ? `Cambiar a ${next.pedagogicalApproach.name}` : "Confirmar cambio",
        message:
          `Este Referente tiene ${units} y ${activities}. ` +
          (formativo
            ? `Con el Enfoque Formativo, ${ejecucion.los} ${executions} evaluativ${ejecucion.o}s existentes perderán el acceso a sus instrumentos. Las rúbricas de ${secuencia.los} ${sequences} dejarán de mostrarse.`
            : `Con el nuevo Enfoque, las narrativas existentes de ${ejecucion.los} ${executions} no se convierten automáticamente en instrumentos.`) +
          (typeChanged && impact.activities > 0
            ? ` ${evaluationTypeMessage(next, impact, initial.executionLabel)}`
            : ""),
      }
    }
    case "evaluationType":
      if (impact.activities === 0) return null
      return {
        field,
        kind: "confirm",
        title: "Cambio de tipo de evaluación",
        message: evaluationTypeMessage(next, impact, initial.executionLabel),
      }
    case "contentLabels": {
      const total = impact.contentUnits + impact.contentActivities
      if (total === 0) return null
      return {
        field,
        kind: "confirm",
        title: "Cambio de nombre del contenido curricular",
        message:
          `${contenido([
            [impact.contentUnits, initial.instrument],
            [impact.contentActivities, initial.executionLabel],
          ])} ${total === 1 ? "cambiará" : "cambiarán"} de rótulo en el Planeador, los listados y los reportes.`,
      }
    }
    case "instrument":
      if (impact.units === 0) return null
      return {
        field,
        kind: "confirm",
        title: "Cambio de nombre del documento agrupador",
        confirmLabel: `Renombrar en ${units}`,
        message:
          `${renombrado(impact.units, initial.instrument, next.instrument)} ` +
          "en todas las pantallas, listados e informes de este Referente.",
      }
    case "executionLabel":
      if (impact.activities === 0) return null
      return {
        field,
        kind: "confirm",
        title: "Cambio de nombre de la unidad de planeación",
        confirmLabel: `Renombrar en ${activities}`,
        message:
          `${renombrado(impact.activities, initial.executionLabel, next.executionLabel)} ` +
          "en el Planeador, los listados, los botones, los informes y las validaciones de este Referente.",
      }
    case "subjectLabel":
      if (!hasUse) return null
      return {
        field,
        kind: "confirm",
        title: "Cambio de nombre del campo de área",
        confirmLabel: "Renombrar el campo de área",
        message:
          `El campo de área de ${units} y ${activities} ` +
          `pasará a llamarse ${next.areaLabel.trim()} en lugar de ${initial.areaLabel.trim()}.`,
      }
    case "educationLevels": {
      const usado = contenido([
        [impact.levelUnits, initial.instrument],
        [impact.levelActivities, initial.executionLabel],
        [impact.levelComponents, initial.level1],
      ])
      if (!usado) return null
      return {
        field,
        kind: "block",
        title: "Retiro de nivel educativo",
        message:
          `No es posible retirar ${names(getRemovedItems(initial.educationLevels, next.educationLevels))}: ` +
          `hay contenido registrado en sus grados (${usado}).`,
      }
    }
    case "areas": {
      const usado = contenido([
        [impact.areaUnits, initial.instrument],
        [impact.areaActivities, initial.executionLabel],
        [impact.areaComponents, initial.level1],
      ])
      if (!usado) return null
      return {
        field,
        kind: "block",
        title: "Retiro de área o dimensión",
        message:
          `No es posible retirar ${names(getRemovedItems(initial.areas, next.areas))}: ` +
          `hay contenido registrado (${usado}).`,
      }
    }
    case "status":
      if (!hasUse) return null
      return {
        field,
        kind: "confirm",
        title: "Inactivación del referente",
        message:
          `Bajo este referente hay ${units} y ${activities}. No se podrán crear más; ` +
          "lo existente se conserva y se puede terminar con su instrumento.",
      }
  }
}

/** Contenido de los modales; omite los campos sin registros afectados. */
export function buildHighImpactAlerts(
  fields: HighImpactField[],
  initial: CurricularReferenceDraft,
  next: CurricularReferenceDraft,
  impact: CurricularReferenceImpact,
): HighImpactAlert[] {
  return fields
    .map((field) => buildAlert(field, initial, next, impact))
    .filter((alert): alert is HighImpactAlert => alert != null)
}

/** Si hay bloqueos, solo se muestran esos. */
export function getVisibleAlerts(alerts: HighImpactAlert[]): HighImpactAlert[] {
  const blocks = alerts.filter((alert) => alert.kind === "block")
  return blocks.length > 0 ? blocks : alerts
}

/** Cancelar el modal revierte los campos a su valor anterior. */
export function revertHighImpactFields(
  values: CurricularReferenceDraft,
  initial: CurricularReferenceDraft,
  fields: HighImpactField[],
): CurricularReferenceDraft {
  const reverted = { ...values }
  for (const field of fields) {
    switch (field) {
      case "pedagogicalApproach":
        reverted.pedagogicalApproach = initial.pedagogicalApproach
        // Regla 2 pudo fijar el tipo al cambiar el enfoque: se revierte junto.
        reverted.evaluationType = initial.evaluationType
        break
      case "evaluationType":
        reverted.evaluationType = initial.evaluationType
        break
      case "contentLabels":
        reverted.level1 = initial.level1
        reverted.level2 = initial.level2
        break
      case "instrument":
        reverted.instrument = initial.instrument
        break
      case "executionLabel":
        reverted.executionLabel = initial.executionLabel
        break
      case "subjectLabel":
        reverted.areaLabel = initial.areaLabel
        break
      case "educationLevels":
        reverted.educationLevels = initial.educationLevels
        break
      case "areas":
        reverted.areas = initial.areas
        break
      case "status":
        reverted.active = initial.active
        break
    }
  }
  return reverted
}
