import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"

/** `?grado=&asignatura=&sedeDocente=&jornadaDocente=` del listado de secuencias. */
export interface FiltrosSecuencia {
  grado?: number
  asignatura?: number
  sedeDocente?: number
  jornadaDocente?: number
}

/** Opciones de Grado y Área presentes en el listado, sin repetidos y ordenadas. */
export function opcionesDeSecuencias(
  unidades: Pick<UnidadTematica, "gradoId" | "grado" | "asignaturaId" | "asignatura">[],
) {
  const unicas = (pares: [number | undefined, string][]) =>
    [...new Map(pares.filter(([id]) => id != null) as [number, string][])]
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.label.localeCompare(b.label, "es"))
  return {
    grados: unicas(unidades.map((u) => [u.gradoId, u.grado])),
    areas: unicas(unidades.map((u) => [u.asignaturaId, u.asignatura])),
  }
}

export function filtraPorGradoYArea<T extends Pick<UnidadTematica, "gradoId" | "asignaturaId">>(
  unidades: T[],
  { grado, asignatura }: FiltrosSecuencia,
): T[] {
  return unidades.filter(
    (u) => (grado == null || u.gradoId === grado) && (asignatura == null || u.asignaturaId === asignatura),
  )
}
