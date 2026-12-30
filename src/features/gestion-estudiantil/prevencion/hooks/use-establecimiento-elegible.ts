import { useState } from "react"

import { useSedesGeQuery } from "@/features/gestion-estudiantil/commons/api/use-opciones-ge"

/** Establecimientos de las sedes del usuario; sin elegir, `inicial` o el primero. */
export function useEstablecimientoElegible(inicial?: number | null) {
  const sedes = useSedesGeQuery().data ?? []
  const [elegido, elegirEstablecimiento] = useState(inicial ? String(inicial) : "")
  const establecimientos = [...new Map(sedes.map((s) => [s.establecimientoId, s.establecimientoNombre]))].map(([id, nombre]) => ({
    value: String(id),
    label: nombre,
  }))
  const establecimiento: number | null = elegido ? Number(elegido) : (sedes[0]?.establecimientoId ?? null)
  return { establecimiento, establecimientos, elegirEstablecimiento }
}
