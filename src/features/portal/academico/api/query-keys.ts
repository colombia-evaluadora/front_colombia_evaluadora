const all = ["portal", "academico"] as const
const estudiante = (matriculaId: number | "none") => [...all, matriculaId] as const

/** Única fuente de las keys del portal › Académico: todo cuelga de la matrícula elegida. */
export const portalAcademicoKeys = {
  all,
  estudiante,
  contexto: (matriculaId: number | "none") => [...estudiante(matriculaId), "contexto"] as const,
  agenda: {
    all: (matriculaId: number | "none") => [...estudiante(matriculaId), "agenda"] as const,
    rango: (matriculaId: number | "none", desde: string, hasta: string) =>
      [...estudiante(matriculaId), "agenda", "rango", desde, hasta] as const,
    proximas: (matriculaId: number | "none") =>
      [...estudiante(matriculaId), "agenda", "proximas"] as const,
    resultados: (matriculaId: number | "none") =>
      [...estudiante(matriculaId), "agenda", "resultados"] as const,
    actividad: (matriculaId: number | "none", id: number | "none") =>
      [...estudiante(matriculaId), "agenda", "actividad", id] as const,
  },
  asistencia: {
    all: (matriculaId: number | "none") => [...estudiante(matriculaId), "asistencia"] as const,
    lista: (matriculaId: number | "none", periodoId: number | "actual") =>
      [...estudiante(matriculaId), "asistencia", "lista", periodoId] as const,
    porInformar: (matriculaId: number | "none") =>
      [...estudiante(matriculaId), "asistencia", "por-informar"] as const,
  },
  horario: (matriculaId: number | "none") => [...estudiante(matriculaId), "horario"] as const,
  informes: {
    lista: (matriculaId: number | "none") => [...estudiante(matriculaId), "informes"] as const,
    perfil: (matriculaId: number | "none", periodoId: number | "none") =>
      [...estudiante(matriculaId), "informes", "perfil", periodoId] as const,
  },
} as const
