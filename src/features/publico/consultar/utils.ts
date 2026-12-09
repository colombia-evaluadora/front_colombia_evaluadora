import type { PeriodoOpcionCupo } from "@/features/coverage/inscripcion-reservas/api/query/use-inscripciones-query"
import type { InscripcionConsulta, OpcionConsulta } from "@/features/publico/consultar/datos-demo"

export const lugarDe = (o: { establecimiento: string; sede: string; jornada: string }) =>
  `${o.establecimiento} · ${o.sede} · ${o.jornada}`

/** Las opciones que la familia eligió y siguen vigentes (sin Descartadas ni la de redistribución), en su orden. */
export function opcionesEditables(insc: InscripcionConsulta): OpcionConsulta[] {
  return insc.opciones
    .filter((o) => o.numero != null && o.estado !== "DESCARTADA" && o.periodoId != null && o.gradoId != null)
    .sort((a, b) => (a.numero ?? 0) - (b.numero ?? 0))
}

export interface OpcionAmpliar {
  periodoId: number
  gradoId: number
  etiqueta: string
}

/**
 * Ampliar (U.3.EST.1a): los períodos de la cascada pública del mismo grupo de admisión (Año, Modalidad y Ciclo) que
 * ofrecen el grado de la inscripción y que aún no son opción suya. El back vuelve a validarlo (Regla 27).
 */
export function opcionesParaAmpliar(periodos: PeriodoOpcionCupo[], insc: InscripcionConsulta): OpcionAmpliar[] {
  const usados = new Set(opcionesEditables(insc).map((o) => o.periodoId))
  return periodos.flatMap((p) => {
    const grado = p.grados.find((g) => g.nombre === insc.grado)
    if (!grado || usados.has(p.periodoId) || p.grupoAdmision !== insc.grupoAdmision) return []
    return [{ periodoId: p.periodoId, gradoId: grado.id, etiqueta: lugarDe(p) }]
  })
}
