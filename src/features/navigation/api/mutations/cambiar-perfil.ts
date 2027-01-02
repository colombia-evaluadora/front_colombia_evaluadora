import type { QueryClient } from "@tanstack/react-query"
import Axios from "axios"

import { avisar } from "@/lib/avisar"
import { registrarPerfil } from "@/features/navigation/api/mutations/registrar-perfil"
import { aplicarPerfilDelToken, fijarPerfilEnServidor } from "@/features/navigation/lib/aplicar-perfil"
import { recordarUltimoPerfil, type Perfil } from "@/features/navigation/lib/perfil"
import { cerrarSesionVencida, isNetworkError } from "@/lib/api-client"
import { renovarEquipoConPerfil } from "@/lib/offline/device-session"

function mensajeDeError(error: unknown): string {
  if (Axios.isAxiosError(error) && error.response?.status === 403) {
    return "Su cuenta ya no tiene ese perfil. Vuelva a iniciar sesión para ver sus perfiles vigentes."
  }
  if (isNetworkError(error)) return "No se pudo cambiar de perfil. Revise su conexión e intente de nuevo."
  return "No se pudo cambiar de perfil. Intente de nuevo."
}

/**
 * Cambio de perfil sin re-login: la página de elegir perfil y el modal del menú usan esta misma acción.
 * Primero lo fija el servidor, que devuelve un token con el perfil (claim `prf`); solo entonces cambian el
 * menú, los datos y la pantalla (`irA`). Si falla no cambia nada y se avisa: el backend seguiría con el
 * perfil anterior.
 */
export async function cambiarPerfil(queryClient: QueryClient, email: string, perfil: Perfil, irA: () => unknown) {
  try {
    await fijarPerfilEnServidor(perfil)
  } catch (error) {
    if (Axios.isAxiosError(error) && error.response?.status === 401) cerrarSesionVencida()
    else avisar(mensajeDeError(error), { variant: "error" })
    return
  }
  recordarUltimoPerfil(email, perfil)
  void registrarPerfil(perfil)
  void renovarEquipoConPerfil(email)
  await aplicarPerfilDelToken(queryClient, perfil, irA)
}
