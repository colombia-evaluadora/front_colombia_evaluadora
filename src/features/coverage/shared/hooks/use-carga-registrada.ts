import { useState } from "react"

import type { PersonaRegistrada } from "@/features/coverage/shared/lib/persona-registrada"

/**
 * Aplica una sola vez por documento lo registrado de la persona y, si cambian el documento, devuelve lo que
 * había antes. Se ajusta durante el render, como el resto del formulario.
 */
export function useCargaRegistrada<T>({
  documento,
  registrada,
  datos,
  cargar,
  deshacer,
}: {
  documento: string
  registrada: PersonaRegistrada | null | undefined
  datos: T
  cargar: (registrada: PersonaRegistrada) => void
  deshacer: (antes: T, registrada: PersonaRegistrada) => void
}) {
  const [carga, setCarga] = useState<{ documento: string; antes: T; registrada: PersonaRegistrada } | null>(null)
  if (carga && carga.documento !== documento) {
    setCarga(null)
    deshacer(carga.antes, carga.registrada)
  } else if (!carga && registrada) {
    setCarga({ documento, antes: datos, registrada })
    cargar(registrada)
  }
}
