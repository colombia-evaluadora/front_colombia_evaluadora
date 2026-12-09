import { useEffect, useEffectEvent, useState } from "react"

import { errorObservacion } from "@/features/planeador/lib/registro-formativo"

const ESPERA_AUTOGUARDADO_MS = 1000

interface Momento {
  id: number
  nombre: string
}

interface Opciones {
  observacionGuardada: string | null | undefined
  /** Momento guardado (INICIO/PROCESO/CIERRE). */
  momentoGuardado: string | null | undefined
  momentos: Momento[]
  /** Solo lectura, sin asistencia o corrección que pide motivo: no se guarda sola. */
  autoguardado: boolean
  guardando: boolean
  guardar: (texto: string, momento: string) => void
}

function idDeMomento(momentos: Momento[], nombre: string | null | undefined): string {
  const buscado = nombre?.trim().toUpperCase()
  if (!buscado) return ""
  const match = momentos.find((m) => m.nombre.trim().toUpperCase() === buscado)
  return match ? String(match.id) : ""
}

/** Texto y Momento de una tarjeta formativa: se guardan solos cuando ambos son válidos. */
export function useAutoguardadoObservacion({
  observacionGuardada,
  momentoGuardado,
  momentos,
  autoguardado,
  guardando,
  guardar,
}: Opciones) {
  const [textoEditado, setTextoEditado] = useState<string | null>(null)
  const [momentoEditado, setMomentoEditado] = useState<string | null>(null)
  const textoVigente = observacionGuardada ?? ""
  const texto = textoEditado ?? textoVigente
  const momentoId = momentoEditado ?? idDeMomento(momentos, momentoGuardado)
  const momentoNombre = momentos.find((m) => String(m.id) === momentoId)?.nombre ?? ""

  const errorTexto = errorObservacion(texto)
  const errorMomento = texto.trim() !== "" && momentoId === "" ? "Seleccione el momento del registro." : null
  const hayCambios =
    texto.trim() !== textoVigente.trim() || (momentoId !== "" && momentoId !== idDeMomento(momentos, momentoGuardado))
  const guardable = hayCambios && texto.trim() !== "" && !errorTexto && !errorMomento

  const guardarVigente = useEffectEvent(() => guardar(texto.trim(), momentoNombre))

  useEffect(() => {
    if (!autoguardado || !guardable || guardando) return
    const espera = setTimeout(guardarVigente, ESPERA_AUTOGUARDADO_MS)
    return () => clearTimeout(espera)
  }, [autoguardado, guardable, guardando, texto, momentoNombre])

  return {
    texto,
    setTexto: setTextoEditado,
    momentoId,
    setMomento: setMomentoEditado,
    errorTexto,
    errorMomento,
    hayCambios,
    guardable,
    momentoNombre,
  }
}
