import type { Actividad } from "@/features/planeador/api/types/actividad"
import { capitalizar, concordancia } from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"

type RecuperacionValores = Pick<
  Actividad,
  "esRecuperacion" | "recuperacionDestino" | "recuperacionActividadId" | "recuperacionPeriodoNivelarId"
>

export type CampoRecuperacion = "recuperacionDestino" | "recuperacionActividadId" | "recuperacionPeriodoNivelarId"

/**
 * Nombre visible de cada campo, en el orden del form (para el aviso de "Complete los campos obligatorios").
 * `rotuloLower` es el rótulo de la actividad en minúscula («actividad», «experiencia»…).
 */
export function etiquetaCampoRecuperacion(campo: CampoRecuperacion, rotuloLower = "actividad"): string {
  if (campo === "recuperacionDestino") return "Modalidad de recuperación"
  if (campo === "recuperacionPeriodoNivelarId") return "Período de Evaluación a nivelar"
  return `${capitalizar(rotuloLower)} sumativ${concordancia(rotuloLower)} original`
}

const CAMPOS_RECUPERACION: CampoRecuperacion[] = [
  "recuperacionDestino",
  "recuperacionActividadId",
  "recuperacionPeriodoNivelarId",
]

/**
 * Espejo de `fn_actividad_validar_recuperacion_config` (sso V496.1), que corre al crear y al
 * actualizar una recuperación (Bloque 0):
 *
 * - modalidad siempre;
 * - ejecución sumativa original solo con Refuerzo (`ACTIVIDAD`);
 * - período a nivelar solo con Nivelación de período (`PERIODO`).
 *
 * Cómo se aplica la nota (Modo de cálculo, %, tope) ya no lo elige el docente: sale de los
 * Criterios de evaluación (Reglas 32 y 33). Lo que depende de datos del servidor (que el
 * origen sea sumativa, de la misma asignatura, con resultados) lo filtra el selector y lo
 * revalida el backend al guardar.
 */
export function erroresRecuperacion(
  values: RecuperacionValores,
  rotuloLower = "actividad",
): Partial<Record<CampoRecuperacion, string>> {
  if (!values.esRecuperacion) return {}
  const errores: Partial<Record<CampoRecuperacion, string>> = {}
  const destino = values.recuperacionDestino

  if (!destino) {
    errores.recuperacionDestino = `Indique qué desea recuperar (${rotuloLower} o nota final).`
  } else if (destino === "ACTIVIDAD" && values.recuperacionActividadId == null) {
    errores.recuperacionActividadId = `Seleccione qué ${rotuloLower} se va a recuperar.`
  } else if (destino === "PERIODO" && values.recuperacionPeriodoNivelarId == null) {
    errores.recuperacionPeriodoNivelarId = "Seleccione el Período de Evaluación a nivelar."
  }
  return errores
}

/** Nombres visibles de los campos de recuperación con error, en orden. */
export function recuperacionFaltantes(values: RecuperacionValores, rotuloLower = "actividad"): string[] {
  const errores = erroresRecuperacion(values, rotuloLower)
  return CAMPOS_RECUPERACION.filter((campo) => errores[campo]).map((campo) =>
    campo === "recuperacionActividadId"
      ? `${etiquetaCampoRecuperacion(campo, rotuloLower)} (${rotuloLower})`
      : etiquetaCampoRecuperacion(campo, rotuloLower),
  )
}
