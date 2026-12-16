import type { ReactNode } from "react"

import { NoticeProvider } from "@/components/notice/notice-context"
import { ChatContenido } from "@/features/comunicaciones/chat/components/chat-contenido"
import { ChatRutaContext, type ChatRuta } from "@/features/comunicaciones/chat/hooks/use-chat-ruta"
import { aBusquedaChat, aBusquedaPortal } from "@/features/portal/comunicaciones/mensajes/utils/ruta-mensajes"
import { portalMensajesRoute } from "@/router"

/** W.17.ACU.1, W.17.HIL.1 y M.2.MOD.4a: la mensajería interna dentro del portal, con la URL `?conversacion=`. */
export function MensajesPortalPage() {
  return (
    <NoticeProvider>
      <RutaMensajesPortal>
        <ChatContenido />
      </RutaMensajesPortal>
    </NoticeProvider>
  )
}

function RutaMensajesPortal({ children }: { children: ReactNode }) {
  const search = portalMensajesRoute.useSearch()
  const navigate = portalMensajesRoute.useNavigate()
  const ruta: ChatRuta = {
    search: aBusquedaChat(search),
    navigate: ({ search: cambiar, replace }) =>
      void navigate({ search: (prev) => aBusquedaPortal(cambiar(aBusquedaChat(prev))) as never, replace }),
    portal: true,
  }
  return <ChatRutaContext value={ruta}>{children}</ChatRutaContext>
}
