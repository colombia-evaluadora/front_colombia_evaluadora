import { useEffect, useState } from "react"

/** El valor cuando deja de cambiar `ms` milisegundos (no gastar el límite por IP en cada tecla). */
export function useValorEstable<T>(valor: T, ms = 600): T {
  const [estable, setEstable] = useState(valor)
  useEffect(() => {
    const t = setTimeout(() => setEstable(valor), ms)
    return () => clearTimeout(t)
  }, [valor, ms])
  return estable
}
