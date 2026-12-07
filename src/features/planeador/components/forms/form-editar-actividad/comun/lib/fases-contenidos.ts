const ES_FASE = /^fase\b/i

/** Texto de cada fase de la estructura: «Fase 1: exploración». Solo las secciones rotuladas como fase. */
export function fasesDeContenidos(contenidos: { titulo?: string; descripcion: string }[]): string[] {
  return contenidos
    .filter((c) => c.titulo && ES_FASE.test(c.titulo.trim()))
    .map((c) => (c.descripcion ? `${c.titulo?.trim()}: ${c.descripcion}` : (c.titulo?.trim() ?? "")))
}
