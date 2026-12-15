import type { AdscripcionNota } from "@/features/academic-management/reports/api/types/externa"

export function agruparAdscripcionPorMatricula(notas: AdscripcionNota[]): Map<number, AdscripcionNota[]> {
  const porMatricula = new Map<number, AdscripcionNota[]>()
  for (const nota of notas) {
    const lista = porMatricula.get(nota.matriculaId)
    if (lista) lista.push(nota)
    else porMatricula.set(nota.matriculaId, [nota])
  }
  return porMatricula
}
