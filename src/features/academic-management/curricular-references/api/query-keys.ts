// Única fuente de las keys del feature. Los valores se conservan: otros features
// (planeador, offline) ya las usan por su valor.
const lista = ["curricular-references"] as const
const detalle = (id: number) => ["curricular-reference", id] as const

export const curricularReferenceKeys = {
  /** Prefijo de todos los listados de referentes. */
  lista,
  listaParams: <P>(params: P) => [...lista, params] as const,
  /** Prefijo de todos los detalles. */
  detalleAll: ["curricular-reference"] as const,
  detalle,
  conflictoActivacion: (id: number | null, nivelesIds: number[]) =>
    [...lista, "conflicto-activacion", id ?? "nuevo", nivelesIds] as const,
} as const
