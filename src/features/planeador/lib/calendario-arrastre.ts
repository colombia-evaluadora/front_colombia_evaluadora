import { diasEntre } from "@/features/planeador/lib/calendario-fechas"

/** Días marcados por un arrastre de `inicio` a `fin` (en cualquier sentido): solo los seleccionables. */
export function diasDeArrastre(inicio: string, fin: string, seleccionables: ReadonlySet<string>): string[] {
  return diasEntre(inicio, fin).filter((fecha) => seleccionables.has(fecha))
}

/** Primer y último día marcados; `null` si el arrastre no toca ningún día seleccionable. */
export function rangoDeArrastre(
  inicio: string,
  fin: string,
  seleccionables: ReadonlySet<string>,
): { desde: string; hasta: string } | null {
  const dias = diasDeArrastre(inicio, fin, seleccionables)
  return dias.length ? { desde: dias[0], hasta: dias[dias.length - 1] } : null
}
