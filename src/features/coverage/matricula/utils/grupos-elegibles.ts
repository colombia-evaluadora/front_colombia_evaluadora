interface ConId {
  id: number | string
}

/** Grupos que se pueden elegir: con cupo o el ya elegido. Sin el dato de cupos (sin conexión), todos. */
export function gruposElegibles<T extends ConId>(grupos: T[], conCupo: ConId[] | undefined, elegido: string): T[] {
  if (!conCupo) return grupos
  const ids = new Set(conCupo.map((g) => String(g.id)))
  return grupos.filter((g) => ids.has(String(g.id)) || String(g.id) === elegido)
}
