import { useEffect } from "react"
import { useLocation } from "@tanstack/react-router"

import { registrarConsulta } from "@/features/portal/api/mutations/registrar-consulta"
import { claveConsulta, seccionPortal } from "@/features/portal/lib/seccion-portal"

const enviadas = new Set<string>()

/** Registra que el acudiente abrió una sección del portal con un estudiante (Administración del Sistema, Sección 13.6). */
export function useRegistrarConsulta(matriculaId: number | null) {
  const seccion = useLocation({ select: (l) => seccionPortal(l.pathname) })

  useEffect(() => {
    if (matriculaId == null || !seccion || !navigator.onLine) return
    const clave = claveConsulta(matriculaId, seccion)
    if (enviadas.has(clave)) return
    enviadas.add(clave)
    registrarConsulta(matriculaId, seccion).catch(() => enviadas.delete(clave))
  }, [matriculaId, seccion])
}
