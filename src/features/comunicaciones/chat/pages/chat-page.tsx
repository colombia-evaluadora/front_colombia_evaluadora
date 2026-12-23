import type { ReactNode } from "react"

import { NoticeProvider } from "@/components/notice/notice-context"
import { ChatContenido } from "@/features/comunicaciones/chat/components/chat-contenido"
import { ChatRutaContext, type ChatRuta } from "@/features/comunicaciones/chat/hooks/use-chat-ruta"
import { chatRoute } from "@/router"

export function ChatPage() {
  return (
    <NoticeProvider>
      <ChatRutaMensajeria>
        <ChatContenido />
      </ChatRutaMensajeria>
    </NoticeProvider>
  )
}

function ChatRutaMensajeria({ children }: { children: ReactNode }) {
  const search = chatRoute.useSearch()
  const navigate = chatRoute.useNavigate()
  const ruta: ChatRuta = { search, navigate: (opciones) => void navigate(opciones as never), portal: false }
  return <ChatRutaContext value={ruta}>{children}</ChatRutaContext>
}
