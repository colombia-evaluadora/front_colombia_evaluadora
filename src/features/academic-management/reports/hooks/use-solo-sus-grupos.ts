import { useUser } from "@/lib/auth"

const ROLES_SOLO_SUS_GRUPOS = ["CEVAL-DOCENTE", "CEVAL-DIRECTOR_GRUPO"]

/** Regla 80: quien solo tiene roles de docente o director de grupo ve únicamente sus grupos; con otro rol, la vista completa. */
export function useSoloSusGrupos(): boolean {
  const { data } = useUser()
  const roles = data?.roles ?? []
  return roles.length > 0 && roles.every((rol) => ROLES_SOLO_SUS_GRUPOS.includes(rol))
}
