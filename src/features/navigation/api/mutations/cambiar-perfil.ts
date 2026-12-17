import type { QueryClient } from "@tanstack/react-query"

import { api, setAuthToken } from "@/lib/api-client"
import type { AuthResponse } from "@/types/api"
import { registrarPerfil } from "@/features/navigation/api/mutations/registrar-perfil"
import { navigationKeys } from "@/features/navigation/api/query-keys"
import { setPerfilDeSesion, type Perfil } from "@/features/navigation/lib/perfil"

/**
 * Cambio de perfil sin re-login: la página de login y el modal del menú usan esta misma acción.
 * auth-center emite un token con el perfil (claim `prf`) y lo guarda para la sesión; el refresh lo
 * re-emite. Así el backend aplica los permisos del perfil elegido y no la unión de todos los roles.
 * Si el endpoint falla, el cambio queda solo en el front, como antes.
 * Se descarta todo lo cacheado con el perfil anterior (§13.2: «los datos cambian por completo») y el
 * menú y sus permisos se vuelven a pedir.
 */
export async function cambiarPerfil(queryClient: QueryClient, email: string, perfil: Perfil) {
  setPerfilDeSesion(email, perfil)
  try {
    const { token }: AuthResponse = await api.post("/auth/perfil", { perfil })
    setAuthToken(token)
  } catch {
    // Sin el endpoint o sin sesión: la siguiente petición lo resuelve (401) o sigue con el token actual.
  }
  void registrarPerfil(perfil)
  queryClient.removeQueries({
    predicate: (q) => q.queryKey[0] !== navigationKeys.all[0] && q.queryKey[0] !== "auth-user",
  })
  await queryClient.resetQueries({ queryKey: navigationKeys.all })
}
