import type { QueryClient } from "@tanstack/react-query"

import { registrarPerfil } from "@/features/navigation/api/mutations/registrar-perfil"
import { navigationKeys } from "@/features/navigation/api/query-keys"
import { setPerfilDeSesion, type Perfil } from "@/features/navigation/lib/perfil"

/**
 * Cambio de perfil sin re-login: la página de login y el modal del menú usan esta misma acción.
 * `resetQueries` y no `removeQueries`: el modal se queda en la pantalla actual y el menú activo
 * tiene que volver a pedirse con el perfil nuevo.
 */
export function cambiarPerfil(queryClient: QueryClient, email: string, perfil: Perfil) {
  setPerfilDeSesion(email, perfil)
  void registrarPerfil(perfil)
  void queryClient.resetQueries({ queryKey: navigationKeys.menu })
}
