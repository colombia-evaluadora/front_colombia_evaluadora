import { parseLocalDate } from "@/features/academic-management/commons/utils/fechas"
import type { ActividadCalendario } from "@/features/planeador/api/query/use-actividades-calendario-query"
import type { DayEvent } from "@/features/planeador/components/planeador-month-grid"

/**
 * Eventos del mes por día: cada actividad va en su celda de inicio y de cierre, validadas por separado contra
 * el mes visible (el endpoint devuelve por solapamiento y anclar por `fecha` la duplicaba en dos meses).
 */
export function eventosDelMes(
  actividades: ActividadCalendario[],
  mesDesde: string,
  mesHasta: string,
  mostrarDocente: boolean,
): Map<number, DayEvent[]> {
  const map = new Map<number, DayEvent[]>()
  function plantar(day: number, a: ActividadCalendario) {
    const list = map.get(day) ?? []
    // `gradoGrupo` ("601"); se cae al id solo si el backend aún no manda `grado_grupo`.
    list.push({
      id: a.id,
      code: a.gradoGrupo ?? String(a.id).slice(-3),
      label: mostrarDocente && a.docenteNombre ? `${a.titulo} · ${a.docenteNombre}` : a.titulo,
      status: a.status,
    })
    map.set(day, list)
  }
  for (const a of actividades) {
    if (a.fechaInicio >= mesDesde && a.fechaInicio <= mesHasta) {
      const inicio = parseLocalDate(a.fechaInicio)
      if (inicio) plantar(inicio.getDate(), a)
    }
    // Un solo día: no se duplica en la misma celda.
    if (a.fechaCierre !== a.fechaInicio && a.fechaCierre >= mesDesde && a.fechaCierre <= mesHasta) {
      const cierre = parseLocalDate(a.fechaCierre)
      if (cierre) plantar(cierre.getDate(), a)
    }
  }
  return map
}

/** Con un "Estado" elegido las demás tarjetas van en 0 (no se manda `estados` a `/stats`). */
export function conteosVisibles<T extends Record<string, number>>(base: T, estado: string | undefined): T {
  if (!estado) return base
  return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, k === estado ? v : 0])) as T
}
