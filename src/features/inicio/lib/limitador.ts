/**
 * Ejecuta como mucho `max` tareas a la vez; las demás esperan su turno en orden de llegada. Quien termina le pasa
 * su turno al siguiente, así nunca hay más de `max` en curso.
 */
export function crearLimitador(max: number) {
  let activas = 0
  const cola: (() => void)[] = []
  return async <T>(tarea: () => Promise<T>): Promise<T> => {
    if (activas < max) activas++
    else await new Promise<void>((turno) => cola.push(turno))
    try {
      return await tarea()
    } finally {
      const siguiente = cola.shift()
      if (siguiente) siguiente()
      else activas--
    }
  }
}
