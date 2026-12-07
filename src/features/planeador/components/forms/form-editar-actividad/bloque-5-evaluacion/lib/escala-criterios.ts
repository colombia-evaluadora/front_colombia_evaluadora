import type { EscalaPrecarga } from "@/features/planeador/api/query/use-escala-precarga-query"
import type { EscalaCriterio, EscalaValoracionTipo, Nivel } from "@/features/planeador/api/types/actividad"
import { cryptoId } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/helpers"

/**
 * Niveles con que nace cada criterio cualitativo (Regla 42): una COPIA de la escala de
 * valoración del período para el nivel de enseñanza del grado. Sin escala configurada
 * arranca con un nivel en blanco (y el form muestra `SinEscalaAviso`).
 */
export function nivelesIniciales(precarga: EscalaPrecarga | undefined): Nivel[] {
  const niveles = precarga?.niveles ?? []
  if (niveles.length === 0) return [{ id: cryptoId(), nombre: "", descripcion: "" }]
  return niveles.map((nivel) => ({ id: cryptoId(), ...nivel }))
}

/** Criterio nuevo (Reglas 40/41/42): numérico con el máximo del formato de calificación, o cualitativo con la escala del período. */
export function nuevoCriterio(tipo: EscalaValoracionTipo, precargaRaw: EscalaPrecarga | undefined): EscalaCriterio {
  // Sin escala no se inventan valores (ni 0-100 ni la nota máxima del formato).
  const precarga = precargaRaw?.sinEscala ? undefined : precargaRaw
  return tipo === "Numérica"
    ? {
        id: cryptoId(),
        nombre: "",
        valorMinimo: precarga?.valorMinimo,
        valorMaximo: precarga?.valorMaximo,
        interpretacion: "",
        niveles: [],
      }
    : { id: cryptoId(), nombre: "", interpretacion: "", niveles: nivelesIniciales(precarga) }
}

/** Regla 42: el valor máximo de un criterio cualitativo es el puntaje más alto de sus niveles. */
export function valorMaximoCriterio(criterio: EscalaCriterio): number | undefined {
  const puntajes = criterio.niveles.map((n) => n.ponderacion).filter((p): p is number => p != null)
  return puntajes.length > 0 ? Math.max(...puntajes) : undefined
}

export function numeroDesdeInput(raw: string): number | undefined {
  return raw === "" ? undefined : Number(raw)
}

/** Modo al que se corrige la escala si el elegido dejó de estar permitido y solo cabe el otro; `null` si no hay que cambiar. */
export function tipoEscalaForzado(
  actual: EscalaValoracionTipo,
  permiteNumerica: boolean,
  permiteCualitativa: boolean,
): EscalaValoracionTipo | null {
  if (actual === "Numérica" && !permiteNumerica && permiteCualitativa) return "Cualitativa"
  if (actual === "Cualitativa" && !permiteCualitativa && permiteNumerica) return "Numérica"
  return null
}
