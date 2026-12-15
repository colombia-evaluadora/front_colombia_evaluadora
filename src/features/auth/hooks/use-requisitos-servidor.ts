import { useEffect, useRef, useState } from "react"

import {
  consultarRequisitos,
  type EnlaceContrasena,
  type RequisitosServidor,
} from "@/features/auth/api/requisitos-contrasena"

const ESPERA_MS = 600
const MIN_LETRAS = 3
const MAX_LETRAS = 64

/**
 * Consulta los requisitos del SSO cuando la persona deja de escribir. No usa React Query: la contraseña quedaría
 * en la key y en la caché. Si el servicio falla, queda sin comprobar y decide el guardado.
 */
export function useRequisitosServidor(
  enlace: EnlaceContrasena | undefined,
  alComprobar: (requisitos: RequisitosServidor) => void,
) {
  const [resultado, setResultado] = useState<{ valor: string; requisitos: RequisitosServidor } | null>(null)
  const espera = useRef<number | undefined>(undefined)
  const ultimo = useRef("")

  useEffect(() => () => window.clearTimeout(espera.current), [])

  function consultar(valor: string) {
    window.clearTimeout(espera.current)
    ultimo.current = valor
    if (!enlace || valor.trim().length < MIN_LETRAS || valor.length > MAX_LETRAS || resultado?.valor === valor) return
    espera.current = window.setTimeout(() => {
      consultarRequisitos(enlace, valor)
        .then((requisitos) => {
          if (ultimo.current !== valor) return
          setResultado({ valor, requisitos })
          alComprobar(requisitos)
        })
        .catch(() => undefined)
    }, ESPERA_MS)
  }

  return {
    consultar,
    requisitosDe: (valor: string) => (resultado?.valor === valor ? resultado.requisitos : undefined),
  }
}
