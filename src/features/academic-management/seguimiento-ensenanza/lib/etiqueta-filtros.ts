import { formatDate } from "@/features/academic-management/commons/utils/fechas"
import type {
  OpcionesSeguimiento,
  OpcionSeguimiento,
  SeguimientoFiltros,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"

/** Membrete del reporte: nombres, nunca ids. `filtros` llega con el rango efectivo, así que nunca queda vacío. */
export function etiquetaFiltros(filtros: SeguimientoFiltros, opciones: OpcionesSeguimiento): string {
  const elegido = (rotulo: string, lista: OpcionSeguimiento[], valor: string) => {
    const nombre = lista.find((o) => o.value === valor)?.label
    return nombre ? `${rotulo}: ${nombre}` : ""
  }
  const busqueda = filtros.search.trim()
  return [
    `Fechas: ${formatDate(filtros.desde)} – ${formatDate(filtros.hasta)}`,
    elegido("Sede", opciones.sedes, filtros.sede),
    elegido("Jornada", opciones.jornadas, filtros.jornada),
    elegido("Grado/Grupo", opciones.grupos, filtros.grupo),
    elegido("Área", opciones.asignaturas, filtros.asignatura),
    elegido("Período", opciones.periodos, filtros.periodo),
    busqueda && `Búsqueda: ${busqueda}`,
  ]
    .filter(Boolean)
    .join(" · ")
}
