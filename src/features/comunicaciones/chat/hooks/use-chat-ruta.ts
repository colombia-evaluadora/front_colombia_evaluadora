import { createContext, useContext } from "react"

import type { ChatSearch } from "@/features/comunicaciones/chat/api/schema"

/** Estado de URL del chat: lo provee cada ruta (Mensajería interna del backoffice o Mensajes del portal). */
export interface ChatRuta {
  search: ChatSearch
  navigate: (opciones: { search: (prev: ChatSearch) => ChatSearch; replace?: boolean }) => void
  /** Portal del acudiente y del estudiante: sin Colevabot, borradores, archivos ni espacios académicos. */
  portal: boolean
}

export const ChatRutaContext = createContext<ChatRuta | null>(null)

export function useChatRuta(): ChatRuta {
  const ruta = useContext(ChatRutaContext)
  if (!ruta) throw new Error("useChatRuta debe usarse dentro de un proveedor de ruta del chat")
  return ruta
}
