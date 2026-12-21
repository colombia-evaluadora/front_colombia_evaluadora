import type { Query, QueryClient } from "@tanstack/react-query"
import type { AnyRouter } from "@tanstack/react-router"
import { toast } from "sonner"

import { paths } from "@/config/paths"
import { navigationKeys } from "@/features/navigation/api/query-keys"
import { PERFIL_LABEL, type Perfil } from "@/features/navigation/lib/perfil"
import { onCambioDeSesion, pedirTokenConPerfil } from "@/lib/api-client"
import { cambiarPerfilPersistido } from "@/lib/offline/query-persister"
import { reconnectRealtime } from "@/lib/realtime"

/** La cuenta es la misma en todos los perfiles; el resto de la caché depende del perfil. */
const depende = (q: Query) => q.queryKey[0] !== "auth-user"
const esMenu = (q: Query) => q.queryKey[0] === navigationKeys.all[0]

/**
 * Deja la pestaña en el perfil del token actual: socket nuevo, menú nuevo, `irA` y todo lo demás otra vez
 * (§13.2: «el menú lateral y los datos cambian por completo»). Se navega antes de repetir lo que está en
 * pantalla: la pantalla de partida puede no existir en el perfil nuevo y solo respondería 403.
 */
export async function aplicarPerfilDelToken(queryClient: QueryClient, perfil: string | null, irA: () => unknown) {
  reconnectRealtime()
  await cambiarPerfilPersistido(perfil)
  queryClient.removeQueries({ type: "inactive", predicate: depende })
  await queryClient.resetQueries({ predicate: esMenu })
  await irA()
  // `reset` y no `invalidate`: los datos del otro perfil no se muestran mientras llegan los nuevos.
  void queryClient.resetQueries({ predicate: (q) => depende(q) && !esMenu(q) })
}

let cambioPropio = false

/** Pide el token con el perfil sin que `seguirPerfilDeSesion` lo tome por un cambio de otra pestaña. */
export async function fijarPerfilEnServidor(perfil: Perfil) {
  cambioPropio = true
  try {
    await pedirTokenConPerfil(perfil)
  } finally {
    cambioPropio = false
  }
}

/**
 * Aplica los cambios de perfil que no hizo esta pestaña: los de otra (comparten la sesión) y los que trae un
 * refresh, p. ej. el que sigue al cierre 4001 del socket. Sin perfil, el guard de `/app` lo vuelve a preguntar.
 */
export function seguirPerfilDeSesion(queryClient: QueryClient, router: AnyRouter) {
  return onCambioDeSesion((anterior, actual) => {
    if (cambioPropio || !anterior || !actual || anterior.sub !== actual.sub) return
    const ruta = router.state.location.pathname as string
    const enApp = ruta.startsWith(paths.app.root.getHref()) || ruta === paths.auth.elegirPerfil.path
    const nombre = PERFIL_LABEL[actual.perfil as Perfil]
    if (enApp && nombre) toast.info(`Ahora está en el perfil ${nombre}. Se cambió desde otra pestaña.`, { id: "perfil-cambiado" })
    void aplicarPerfilDelToken(queryClient, actual.perfil, () =>
      enApp ? router.navigate({ to: paths.app.root.getHref(), ignoreBlocker: true }) : undefined,
    )
  })
}
