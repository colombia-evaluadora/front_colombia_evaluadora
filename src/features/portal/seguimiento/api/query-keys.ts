type Matricula = number | "none"

const all = ["portal", "seguimiento"] as const
const seccion = <S extends string>(nombre: S) => [...all, nombre] as const

/** Única fuente de las keys de Portal › Seguimiento: cada pantalla cuelga de su sección y de la matrícula elegida. */
export const seguimientoKeys = {
  all,
  anotaciones: {
    all: seccion("anotaciones"),
    lista: (m: Matricula) => [...seccion("anotaciones"), m] as const,
  },
  observaciones: {
    all: seccion("observaciones"),
    lista: (m: Matricula) => [...seccion("observaciones"), m] as const,
  },
  citaciones: {
    all: seccion("citaciones"),
    lista: (m: Matricula) => [...seccion("citaciones"), m] as const,
  },
  compromisos: {
    all: seccion("compromisos"),
    lista: (m: Matricula) => [...seccion("compromisos"), m] as const,
  },
  procesos: {
    all: seccion("procesos"),
    lista: (m: Matricula) => [...seccion("procesos"), m] as const,
  },
  plan: {
    all: seccion("plan"),
    preventivo: (m: Matricula) => [...seccion("plan"), m, "preventivo"] as const,
    piar: (m: Matricula) => [...seccion("plan"), m, "piar"] as const,
  },
  actividades: {
    all: seccion("actividades"),
    detalle: (m: Matricula) => [...seccion("actividades"), m] as const,
    estrategias: (m: Matricula) => [...seccion("actividades"), m, "estrategias"] as const,
  },
  familia: {
    all: seccion("familia"),
    opciones: [...seccion("familia"), "opciones"] as const,
    detalle: (m: Matricula) => [...seccion("familia"), m] as const,
  },
} as const
