import { useEffect, useState } from "react"

/**
 * Segundos que le quedan al intento según el servidor (`segundosRestantes` al momento de `recibidoEn`).
 * Corre aunque no haya red: el cierre lo hace el servidor.
 */
export function useRelojIntento(segundosRestantes: number | null, recibidoEn: number) {
  const [ahora, setAhora] = useState(() => Date.now())
  const activo = segundosRestantes != null

  useEffect(() => {
    if (!activo) return
    const id = setInterval(() => setAhora(Date.now()), 1000)
    return () => clearInterval(id)
  }, [activo])

  if (!activo) return null
  return Math.max(0, segundosRestantes - (ahora - recibidoEn) / 1000)
}
