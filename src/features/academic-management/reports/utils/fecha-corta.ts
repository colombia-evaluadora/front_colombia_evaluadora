import { format, parseISO } from "date-fns"

/** Marca de tiempo (ISO) → dd/MM/yyyy en hora local; `null` si falta o no es fecha. */
export function fechaCorta(valor: string | null): string | null {
  if (!valor) return null
  const fecha = parseISO(valor)
  return Number.isNaN(fecha.getTime()) ? null : format(fecha, "dd/MM/yyyy")
}

/** Columna `DATE`, que llega como medianoche UTC: se toma el día tal cual, sin correrlo por la zona horaria. */
export function diaCorto(valor: string | null): string | null {
  return fechaCorta(valor?.slice(0, 10) ?? null)
}
