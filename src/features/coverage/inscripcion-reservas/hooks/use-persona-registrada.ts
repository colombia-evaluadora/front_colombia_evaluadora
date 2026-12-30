import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { findMatriculaUsuarioPorDocumento } from "@/features/coverage/matricula/api/query/use-matricula-usuario-por-documento"
import { inscripcionesKeys } from "@/features/coverage/inscripcion-reservas/api/query/use-inscripciones-query"

const ESPERA_MS = 600
const DOCUMENTO_MIN = 5

/**
 * Persona ya registrada con ese documento (Reglas 3 y 8): `undefined` mientras busca o sin documento
 * suficiente, `null` si no existe.
 */
export function usePersonaRegistrada(documento: string, activa = true) {
  const limpio = documento.trim()
  const [buscado, setBuscado] = useState("")
  useEffect(() => {
    const t = setTimeout(() => setBuscado(limpio), ESPERA_MS)
    return () => clearTimeout(t)
  }, [limpio])

  const { data } = useQuery({
    queryKey: [...inscripcionesKeys.all, "persona", buscado || "none"] as const,
    // Por el número, sin importar el tipo (Regla 3).
    queryFn: () => findMatriculaUsuarioPorDocumento(null, buscado),
    enabled: activa && buscado.length >= DOCUMENTO_MIN,
    staleTime: 60_000,
  })
  return activa && buscado === limpio && buscado.length >= DOCUMENTO_MIN ? data : undefined
}
