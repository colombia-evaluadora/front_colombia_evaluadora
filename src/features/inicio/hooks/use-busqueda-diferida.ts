import { useRef, useState } from "react"

/**
 * Texto de un buscador que actualiza la URL al dejar de escribir (no en cada tecla): `texto` va al campo y
 * `onBuscar` recibe el valor ya recortado, 300 ms después de la última tecla.
 */
export function useBusquedaDiferida(inicial: string, onBuscar: (texto: string) => void) {
  const [texto, setTexto] = useState(inicial)
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined)
  const buscar = (valor: string) => {
    setTexto(valor)
    clearTimeout(espera.current)
    espera.current = setTimeout(() => onBuscar(valor.trim()), 300)
  }
  return { texto, buscar }
}
