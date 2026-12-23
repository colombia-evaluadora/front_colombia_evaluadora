import { useSyncExternalStore } from "react"

import { useUser } from "@/lib/auth"
import { perfilesDeRoles, usePerfilActivo, type Perfil } from "@/features/navigation/lib/perfil"
import { perfilDePortal, perfilVeEstudiantes } from "@/features/portal/utils/perfil-portal"
import {
  useMisEstudiantesQuery,
  type EstudiantePortal,
} from "@/features/portal/api/query/use-mis-estudiantes-query"

/*
 * El estudiante elegido en la cabecera del portal vale para todas sus pantallas mientras dure la sesión del
 * navegador (sessionStorage, como el perfil): no viaja en la URL de cada página. Sin almacenamiento (modo
 * privado) vale hasta recargar, por eso se guarda también en memoria.
 */
const CLAVE = "ce:portal-estudiante"
const oyentes = new Set<() => void>()
let enMemoria: number | null = null

function leer(): number | null {
  try {
    const v = globalThis.sessionStorage?.getItem(CLAVE)
    const n = v ? Number(v) : NaN
    return Number.isFinite(n) ? n : enMemoria
  } catch {
    return enMemoria
  }
}

export function elegirEstudiantePortal(matriculaId: number) {
  enMemoria = matriculaId
  try {
    globalThis.sessionStorage?.setItem(CLAVE, String(matriculaId))
  } catch {
    // Sin almacenamiento: queda en memoria.
  }
  oyentes.forEach((o) => o())
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente)
  return () => oyentes.delete(oyente)
}

function usePerfilPortal(): Perfil | null {
  const { data: user } = useUser()
  return perfilDePortal(perfilesDeRoles(user?.roles), usePerfilActivo())
}

/** ¿La sesión es la del perfil Acudiente? (una cuenta solo acudiente, o la que eligió ese perfil). */
export function useEsAcudiente(): boolean {
  return usePerfilPortal() === "ACUDIENTE"
}

/**
 * Estudiante del portal: el elegido en la cabecera o, si no hay (o ya no está en la lista), el primero. El
 * estudiante con cuenta tiene uno solo (el suyo) y no elige.
 */
export function useEstudiantePortal(): {
  estudiantes: EstudiantePortal[]
  estudiante: EstudiantePortal | null
  elegir: (matriculaId: number) => void
  isPending: boolean
  isError: boolean
} {
  const veEstudiantes = perfilVeEstudiantes(usePerfilPortal())
  const query = useMisEstudiantesQuery(veEstudiantes)
  const elegido = useSyncExternalStore(suscribir, leer, () => null)
  const estudiantes = query.data ?? []
  const estudiante = estudiantes.find((e) => e.matriculaId === elegido) ?? estudiantes[0] ?? null
  return {
    estudiantes,
    estudiante,
    elegir: elegirEstudiantePortal,
    isPending: veEstudiantes && query.isPending,
    isError: query.isError,
  }
}
