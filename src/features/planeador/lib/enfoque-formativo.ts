/**
 * Única definición de "el enfoque del referente es formativo" (Preescolar):
 * la comparten el detalle, la ficha (crear/modificar) y la vista de impresión.
 * El backend manda `es_evaluativo` (boolean) y/o `enfoque_valor`; si viene
 * `es_evaluativo`, manda sobre `enfoque_valor`.
 */
export function esEnfoqueFormativo(row: {
  es_evaluativo?: boolean | null
  enfoque_valor?: string | null
}): boolean {
  return typeof row.es_evaluativo === "boolean" ? !row.es_evaluativo : row.enfoque_valor === "FORMATIVO"
}
