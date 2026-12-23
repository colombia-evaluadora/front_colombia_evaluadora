/** El backend responde 22023 con este texto cuando la actividad no tiene cupo (Regla 31). */
const CUPO_COMPLETO = /cupo completo/i
/** El backend responde 23505 con este texto cuando el nombre ya existe en el Período Académico. */
const NOMBRE_REPETIDO = /ya existe la actividad/i

/** Mensaje de cupo lleno para mostrarlo en el campo Estudiante, o `null` si el error es otro. */
export const mensajeCupoCompleto = (mensaje: string): string | null => (CUPO_COMPLETO.test(mensaje) ? mensaje : null)

/** Campo del formulario al que pertenece un rechazo del backend al guardar la actividad (V620). */
const CAMPO_POR_MENSAJE = [
  [NOMBRE_REPETIDO, "nombre"],
  [/no se puede extender su fecha de fin/i, "fin"],
  [/su tipo no puede cambiar/i, "tipo"],
  [/no se puede agregar la entidad externa/i, "entidad"],
] as const

export type CampoConErrorDelBackend = (typeof CAMPO_POR_MENSAJE)[number][1]

/** Campo donde mostrar el mensaje, o `null` si va en el banner. */
export const campoDelError = (mensaje: string): CampoConErrorDelBackend | null =>
  CAMPO_POR_MENSAJE.find(([patron]) => patron.test(mensaje))?.[1] ?? null
