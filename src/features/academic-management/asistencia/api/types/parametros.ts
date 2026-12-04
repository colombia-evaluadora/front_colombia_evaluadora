/** `GET /asistencias/parametros` (SSO V793), columna `datos`: Regla 122 del establecimiento de la sede. */
export interface ParametrosAsistencia {
  establecimiento: number
  /** Umbral de ausentismo crónico (%), de 1 a 100. */
  umbralAusentismoCronico: number
  /** Valor por defecto (10) cuando el establecimiento no lo ha guardado. */
  predeterminado: number
  puedeEditar: boolean
}
