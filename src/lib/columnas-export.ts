import type { Table } from "@tanstack/react-table"

/**
 * Exportar solo las columnas visibles de una tabla, en su orden. Cada tabla dice qué claves del reporte
 * (`application.yml` de reporting-service, o sus columnas de CSV) corresponden a cada id de columna; una
 * columna sin clave (selección, acciones, expandir) no se exporta. Una columna de la tabla puede dar
 * varias del reporte (p. ej. "Estudiante" → documento y nombre).
 */
export function columnasVisiblesExport<T>(table: Table<T>, mapa: Record<string, readonly string[]>): string[] {
  return table.getVisibleLeafColumns().flatMap((c) => mapa[c.id] ?? [])
}

// El botón Exportar suele vivir fuera de la tabla (en el título de la página): la tabla publica aquí, por
// clave de reporte, lo que está visible y el botón lo lee al pulsar. Se escribe en cada render de la
// tabla; sin tabla montada no hay entrada y el reporte sale con todas sus columnas.
const publicadas = new Map<string, string[]>()

export function publicarColumnasExport<T>(reporte: string, table: Table<T>, mapa: Record<string, readonly string[]>) {
  publicadas.set(reporte, columnasVisiblesExport(table, mapa))
}

/** Columnas visibles publicadas para el reporte, o undefined (todas). Nunca una lista vacía. */
export function columnasExport(reporte: string): string[] | undefined {
  const c = publicadas.get(reporte)
  return c && c.length > 0 ? c : undefined
}

/** CSV del lado del cliente: cada columna visible con su título y cómo sacar el valor de una fila. */
export function columnasCsv<T, F>(
  table: Table<T>,
  mapa: Record<string, readonly (readonly [string, (fila: F) => string | number])[]>,
) {
  const visibles = table.getVisibleLeafColumns().flatMap((c) => mapa[c.id] ?? [])
  return {
    cabecera: visibles.map(([titulo]) => titulo),
    fila: (f: F) => visibles.map(([, valor]) => valor(f)),
  }
}
