/**
 * Largo máximo del texto de un criterio de la unidad ("Agregar criterio").
 * La columna `TCRITERIO_UNIDAD.DESCRIPCION` es VARCHAR(4000) y el back no
 * limita más (`fn_unidad_validar_criterio_texto`, V492.1, solo exige que no
 * esté vacío); 500 = mismo tope que la descripción de la unidad.
 */
export const CRITERIO_UNIDAD_MAX = 500

/** Error del texto del criterio, o `undefined` si es válido. §4 no restringe caracteres. */
export function validarCriterioUnidad(nombre: string): string | undefined {
  const texto = (nombre ?? "").trim()
  if (!texto) return "El criterio es obligatorio"
  if (texto.length > CRITERIO_UNIDAD_MAX) {
    return `El criterio admite máximo ${CRITERIO_UNIDAD_MAX} caracteres (tiene ${texto.length})`
  }
  return undefined
}

/** §4 de la especificación: criterio 4-150 caracteres, indicador de cada nivel 10-500. */
export const CRITERIO_NOMBRE_MIN = 4
export const CRITERIO_NOMBRE_MAX = 150
export const INDICADOR_MIN = 10
export const INDICADOR_MAX = 500

function validarLargo(valor: string, etiqueta: string, min: number, max: number): string | undefined {
  const texto = (valor ?? "").trim()
  if (!texto) return `${etiqueta} es obligatorio`
  if (texto.length < min) return `${etiqueta} debe tener al menos ${min} caracteres (tiene ${texto.length})`
  if (texto.length > max) return `${etiqueta} admite máximo ${max} caracteres (tiene ${texto.length})`
  return undefined
}

export function validarNombreCriterio(nombre: string): string | undefined {
  return validarLargo(nombre, "El criterio", CRITERIO_NOMBRE_MIN, CRITERIO_NOMBRE_MAX)
}

export function validarIndicador(indicador: string): string | undefined {
  return validarLargo(indicador, "El indicador", INDICADOR_MIN, INDICADOR_MAX)
}
