/**
 * Autoguardado del intento (W.19.CUE.2): una cadena por pregunta, así dos cambios rápidos llegan en orden y gana el
 * último. `vaciar` envía lo que aún espera y reintenta lo fallido antes de finalizar.
 */
export function crearColaGuardado<T>(enviar: (valor: T) => Promise<unknown>, alCambiar: (sinGuardar: number) => void = () => {}) {
  const porEnviar = new Map<number, T>()
  const esperas = new Map<number, ReturnType<typeof setTimeout>>()
  const cadenas = new Map<number, Promise<void>>()
  const fallidos = new Map<number, T>()
  const enVuelo = new Map<number, number>()

  const sinGuardar = () => new Set([...porEnviar.keys(), ...fallidos.keys(), ...enVuelo.keys()]).size
  const avisar = () => alCambiar(sinGuardar())

  function lanzar(clave: number) {
    clearTimeout(esperas.get(clave))
    esperas.delete(clave)
    if (!porEnviar.has(clave)) return
    const valor = porEnviar.get(clave)!
    porEnviar.delete(clave)
    enVuelo.set(clave, (enVuelo.get(clave) ?? 0) + 1)
    const terminar = () => {
      const quedan = enVuelo.get(clave)! - 1
      if (quedan > 0) enVuelo.set(clave, quedan)
      else enVuelo.delete(clave)
      avisar()
    }
    cadenas.set(
      clave,
      (cadenas.get(clave) ?? Promise.resolve()).then(() =>
        enviar(valor).then(
          () => {
            fallidos.delete(clave)
            terminar()
          },
          () => {
            fallidos.set(clave, valor)
            terminar()
          },
        ),
      ),
    )
  }

  return {
    programar(clave: number, valor: T, espera = 0) {
      porEnviar.set(clave, valor)
      fallidos.delete(clave)
      clearTimeout(esperas.get(clave))
      if (espera > 0) esperas.set(clave, setTimeout(() => lanzar(clave), espera))
      else lanzar(clave)
      avisar()
    },
    /** `true` si todo quedó guardado. */
    async vaciar() {
      for (const clave of [...porEnviar.keys()]) lanzar(clave)
      await Promise.all(cadenas.values())
      for (const [clave, valor] of [...fallidos]) {
        porEnviar.set(clave, valor)
        lanzar(clave)
      }
      await Promise.all(cadenas.values())
      return sinGuardar() === 0
    },
    sinGuardar,
  }
}
