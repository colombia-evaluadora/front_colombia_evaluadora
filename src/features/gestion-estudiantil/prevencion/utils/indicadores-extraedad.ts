/** Indicadores de extraedad e inclusión (G.8.IND.1): código del back, título, ayuda y si llevan plazo configurable. */
export const INDICADORES_EXTRAEDAD = [
  {
    codigo: "RIESGO_INTERVENIDO",
    titulo: "Riesgo de extraedad intervenido",
    ayuda: "Estudiantes con alerta de riesgo de extraedad con plan preventivo guardado dentro del plazo, sobre los exigibles.",
    resumen: "intervenidos con plan",
    base: "estudiantes con riesgo exigible",
    conPlazo: true,
  },
  {
    codigo: "ALERTA_VALORADA",
    titulo: "Alertas de extraedad valoradas",
    ayuda: "Estudiantes con alerta de extraedad valorada con plan de acción o alternativa acordada dentro del plazo, sobre los exigibles.",
    resumen: "valorados con plan",
    base: "estudiantes con alerta exigible",
    conPlazo: true,
  },
  {
    codigo: "ALTERNATIVA_INICIADA",
    titulo: "Alternativas educativas iniciadas",
    ayuda: "Alternativas acordadas cuyo inicio se confirmó en o antes de la fecha acordada, sobre las exigibles.",
    resumen: "iniciaron",
    base: "estudiantes con alternativa exigible",
    conPlazo: false,
  },
  {
    codigo: "PLANES_CUMPLIDOS",
    titulo: "Planes de acompañamiento cumplidos",
    ayuda: "Planes superados sobre los planes terminados (superados más incumplidos).",
    resumen: "superados",
    base: "planes terminados",
    conPlazo: false,
  },
  {
    codigo: "HISTORIAS_COMPLETAS",
    titulo: "Historias escolares completas",
    ayuda: "Estudiantes cuya historia escolar está completa sobre los exigibles.",
    resumen: "completas",
    base: "estudiantes exigibles",
    conPlazo: false,
  },
] as const

export type CodigoIndicadorExtraedad = (typeof INDICADORES_EXTRAEDAD)[number]["codigo"]

/** Color del Badge de nivel: Alto es el más grave. */
export function colorNivel(nivel: string | null): "destructive" | "warning" | "success" | "neutral" {
  const n = nivel?.trim().toLowerCase()
  if (n === "alto") return "destructive"
  if (n === "medio") return "warning"
  if (n === "bajo") return "success"
  return "neutral"
}

/** «7,5» o «7.5» a número; vacío a null; texto no numérico a NaN (lo valida el diálogo). */
export function parseDecimal(texto: string): number | null {
  const t = texto.trim().replace(",", ".")
  return t === "" ? null : Number(t)
}

/** Umbrales Medio (0,1 a 99,9) y Alto (0,2 a 100): juntos o ninguno, con un decimal y Alto mayor que Medio. */
export function erroresUmbrales(medio: number | null, alto: number | null) {
  const rango = (v: number | null, min: number, max: number) =>
    v != null && !(v >= min && v <= max && Number(v.toFixed(1)) === v)
      ? `De ${String(min).replace(".", ",")} a ${String(max).replace(".", ",")}, con un decimal.`
      : undefined
  return {
    medio: rango(medio, 0.1, 99.9) ?? (medio == null && alto != null ? "Se fijan juntos: falta el umbral Medio." : undefined),
    alto:
      rango(alto, 0.2, 100) ??
      (alto == null && medio != null
        ? "Se fijan juntos: falta el umbral Alto."
        : medio != null && alto != null && alto <= medio
          ? "El umbral Alto debe ser mayor que el Medio."
          : undefined),
  }
}

export const textoDecimal = (v: number | null | undefined): string => (v == null ? "" : String(v).replace(".", ","))
