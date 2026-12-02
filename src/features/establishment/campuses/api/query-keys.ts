const all = ["campuses"] as const
const detalle = (id: number | string | null | undefined) => [...all, id] as const

export const campusKeys = {
  all,
  lista: <P>(params: P) => [...all, params] as const,
  detalle,
  /** Catálogo de especialidades de la sede: cuelga del detalle. */
  especialidades: (id: number | null | undefined) => [...detalle(id), "especialidades"] as const,
  /** Condiciones de la sede y otras plantas físicas (informe 3.1): cuelgan del detalle. */
  condiciones: (id: number | null | undefined) => [...detalle(id), "condiciones"] as const,
  /** TIC de la sede (C600 módulo VIII): cuelgan del detalle. */
  tic: (id: number | null | undefined) => [...detalle(id), "tic"] as const,
  /** Inscripciones, reservas y periodos en curso: se advierten antes de moverla o convertirla. */
  procesos: (id: number | null | undefined) => [...detalle(id), "procesos-en-curso"] as const,
  options: () => [...all, "options"] as const,
  /** EE donde el usuario puede crear sedes (selector de Nueva sede). */
  establecimientosDisponibles: () => [...all, "establecimientos-disponibles"] as const,
  /** Sedes de un establecimiento (para advertir un nombre repetido). */
  porEstablecimiento: (establishmentId: number | null | undefined) =>
    [...all, "por-establecimiento", establishmentId] as const,
  consecutivo: (establishmentId: number | null | undefined) => [...all, "consecutivo", establishmentId] as const,
  /** Lista general de especialidades: no depende de ninguna sede. */
  catalogoEspecialidades: () => ["especialidades-sede-catalogo"] as const,
  zonas: (establishmentId: number | null | undefined) => ["zonas-sede", establishmentId] as const,
} as const
