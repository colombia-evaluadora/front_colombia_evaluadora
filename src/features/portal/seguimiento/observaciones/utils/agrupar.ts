import type { ObservacionesDelPeriodo } from "@/features/portal/seguimiento/observaciones/api/types"

export interface ObservacionRow {
  fk_tperiodo_evaluacion: number
  periodo_nombre: string | null
  periodo_orden: number | null
  anio: number | null
  pk: number
  fecha: string
  titulo: string | null
  observacion: string | null
}

/** Agrupa por período, el de mayor orden (y año) primero, y dentro de cada uno la más reciente primero. */
export function agruparPorPeriodo(filas: ObservacionRow[]): ObservacionesDelPeriodo[] {
  const grupos = new Map<string, { orden: number; datos: ObservacionesDelPeriodo }>()
  for (const f of filas) {
    const clave = `${f.anio ?? ""}-${f.fk_tperiodo_evaluacion}`
    const grupo = grupos.get(clave) ?? {
      orden: (f.anio ?? 0) * 1000 + (f.periodo_orden ?? 0),
      datos: { periodoId: f.fk_tperiodo_evaluacion, nombre: f.periodo_nombre ?? "", anio: f.anio, observaciones: [] },
    }
    grupo.datos.observaciones.push({
      id: f.pk,
      fecha: f.fecha.slice(0, 10),
      titulo: f.titulo ?? "",
      texto: f.observacion ?? "",
    })
    grupos.set(clave, grupo)
  }
  return [...grupos.values()]
    .sort((a, b) => b.orden - a.orden)
    .map(({ datos }) => ({
      ...datos,
      observaciones: datos.observaciones.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id),
    }))
}
