import { PERIODO_FINAL_ID } from "@/features/academic-management/reports/api/types"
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

const abreviacion = (p: OpcionEstadistica): string =>
  typeof p.extra.abreviacion === "string" ? p.extra.abreviacion : p.nombre

/** Las filas de transición y evolución traen el período por nombre; sin coincidencia se deja tal cual. */
export function abreviarPeriodo(periodos: OpcionEstadistica[], nombre: string): string {
  // El backend añade « · sede · …» a los períodos homónimos en las opciones, no en las filas.
  const periodo = periodos.find((p) => String(p.extra.nombreBase ?? p.nombre).split(" · ")[0] === nombre)
  return typeof periodo?.extra.abreviacion === "string" ? periodo.extra.abreviacion : nombre
}

/** «PE1 · Grupos 6°A, 6°B»: encabezado de la vista y resumen de filtros del reporte. */
export function tituloSeleccion(
  periodos: OpcionEstadistica[],
  grupos: OpcionEstadistica[],
  periodosElegidos: number[],
  gruposElegidos: number[],
  anio?: number,
): string {
  // El Informe final es del año, no de los grupos elegidos.
  if (anio != null && periodosElegidos.includes(PERIODO_FINAL_ID)) return `Informe final · Año ${anio}`
  const elegidos = new Set(periodosElegidos)
  const nombresPeriodos = new Set(periodos.filter((p) => elegidos.has(p.id)).map(abreviacion))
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
