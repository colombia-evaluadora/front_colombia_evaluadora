const all = ["establishments"] as const
const orientaciones = [...all, "orientaciones"] as const
const vinculos = [...all, "vinculos"] as const

export const establishmentKeys = {
  all,
  lista: <P>(params: P) => [...all, params] as const,
  detalle: (id: number | string | null | undefined) => [...all, id] as const,
  options: () => [...all, "options"] as const,
  permisoGestion: () => [...all, "permiso-gestion"] as const,
  /** Orientaciones recibidas (informe, 2.3): prefijo de su lista, su contador y sus detalles. */
  orientaciones: {
    all: orientaciones,
    lista: <P>(params: P) => [...orientaciones, "lista", params] as const,
    detalle: (id: number | "none") => [...orientaciones, "detalle", id] as const,
  },
  /** Vínculos de participación (informe, 2.4): lista, detalle y búsqueda de la persona por documento. */
  vinculos: {
    all: vinculos,
    lista: <P>(params: P) => [...vinculos, "lista", params] as const,
    detalle: (id: number | "none") => [...vinculos, "detalle", id] as const,
    persona: <P>(params: P) => [...vinculos, "persona", params] as const,
  },
} as const
