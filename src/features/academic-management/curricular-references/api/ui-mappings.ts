import { toSentenceCase } from "@/lib/utils"

export { toSentenceCase }

/**
 * Nombre de área, nivel o grado: se muestra como se escribió (siglas y números romanos); solo los que vienen
 * en mayúsculas sostenidas pasan a inicial mayúscula.
 */
export function nombreVisible(value: string): string {
  if (value !== value.toUpperCase()) return value
  return toSentenceCase(value).replace(/\b(ii|iii|iv|vi|vii|viii|ix)\b/g, (romano) => romano.toUpperCase())
}

type BadgeColor = "success" | "neutral"

interface BadgeProps {
  variant: "soft"
  color: BadgeColor
}

export function curricularReferenceStatusBadge(active: boolean): BadgeProps {
  return { variant: "soft", color: active ? "success" : "neutral" }
}

export function curricularReferenceStatusLabel(active: boolean): string {
  return active ? "Activo" : "Inactivo"
}

export interface CurricularReferenceStatusPeriod {
  from: string
  to: string | null
}

export function curricularReferenceStatusPeriod(reference: {
  active: boolean
  createdYear: number
  deactivatedYear: number | null
}): CurricularReferenceStatusPeriod {
  if (reference.active) return { from: `Desde ${reference.createdYear}`, to: null }
  if (reference.deactivatedYear) {
    return { from: `Desde ${reference.createdYear}`, to: `Hasta ${reference.deactivatedYear}` }
  }
  return { from: `${reference.createdYear}`, to: null }
}

/** Fecha corta es-CO de un timestamp del backend; "" si no hay o no parsea. */
export function formatLastModifiedDate(value: string | null | undefined): string {
  if (!value) return ""
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString("es-CO", { day: "2-digit", month: "2-digit", year: "numeric" })
}
