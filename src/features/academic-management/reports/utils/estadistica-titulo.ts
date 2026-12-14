import type { OpcionEstadistica } from "@/features/academic-management/reports/api/types/estadistica"

const MAX_GRUPOS_EN_TITULO = 3

/** Antepone los datos de `extra` (sede, jornada) que distinguen opciones: con un solo valor no se escriben. */
export function etiquetarOpciones(opciones: OpcionEstadistica[], claves: string[]): OpcionEstadistica[] {
  const distintas = claves.filter((clave) => new Set(opciones.map((o) => o.extra[clave]).filter(Boolean)).size > 1)
  if (distintas.length === 0) return opciones
  return opciones.map((o) => ({
    ...o,
    nombre: [...distintas.map((clave) => o.extra[clave]), o.nombre].filter(Boolean).join(" · "),
    // El nombre sin prefijo: el título lo usa cuando lo elegido no necesita distinguirse.
    extra: { ...o.extra, nombreBase: o.nombre },
  }))
}

/** «PE1 · Grupos 6°A, 6°B»: encabezado de la vista y resumen de filtros del reporte. */
export function tituloSeleccion(
  periodos: OpcionEstadistica[],
  grupos: OpcionEstadistica[],
  periodosElegidos: number[],
  gruposElegidos: number[],
): string {
  const elegidos = new Set(periodosElegidos)
  const nombresPeriodos = new Set(
    periodos
      .filter((p) => elegidos.has(p.id))
      .map((p) => (typeof p.extra.abreviacion === "string" ? p.extra.abreviacion : p.nombre)),
  )
  const marcados = new Set(gruposElegidos)
  const seleccion = grupos
    .filter((g) => marcados.has(g.id))
    .map((g) => ({ ...g, nombre: typeof g.extra.nombreBase === "string" ? g.extra.nombreBase : g.nombre }))
  const nombres = etiquetarOpciones(seleccion, ["sede", "jornada"]).map((g) => g.nombre)
  const etiqueta =
    nombres.length > MAX_GRUPOS_EN_TITULO
      ? `${nombres.length} grupos`
      : `${nombres.length === 1 ? "Grupo" : "Grupos"} ${nombres.join(", ")}`
  return `${[...nombresPeriodos].join(", ")} · ${etiqueta}`
}
