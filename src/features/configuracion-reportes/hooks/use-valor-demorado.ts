import { useEffect, useState } from "react"

/** El valor tras `ms` sin cambios: el buscador del combo no consulta en cada tecla. */
export function useValorDemorado<T>(valor: T, ms = 300): T {
  const [demorado, setDemorado] = useState(valor)
  useEffect(() => {
    const temporizador = setTimeout(() => setDemorado(valor), ms)
    return () => clearTimeout(temporizador)
  }, [valor, ms])
  return demorado
}
