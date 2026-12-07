import { parseDateValue } from "@/lib/date-value"

const DIA_MS = 86_400_000

/** Tope de la duración estimada cuando la configuración no trae uno. */
export const DURACION_MAX = 999

/** Semana de una fecha `yyyy-MM-dd`: `floor((fecha - calendarioInicio) / 7) + 1` (la misma cuenta del back). */
export function semanaDe(fecha: string, calendarioInicio: Date | null): number | null {
  const date = parseDateValue(fecha)
  if (!date || !calendarioInicio) return null
  const dias = Math.round((date.getTime() - calendarioInicio.getTime()) / DIA_MS)
  return Math.floor(dias / 7) + 1
}

/** Tope de duración: el de la unidad elegida (sesiones u otra) acotado por el general de la configuración. */
export function duracionMaxima(
  duracion: { max?: number | null; maxSesiones?: number | null; maxGeneral?: number | null } | undefined,
  unidadValor: string | undefined,
): number {
  return Math.min(
    unidadValor === "SESIONES" ? (duracion?.maxSesiones ?? DURACION_MAX) : (duracion?.max ?? DURACION_MAX),
    duracion?.maxGeneral ?? DURACION_MAX,
  )
}
