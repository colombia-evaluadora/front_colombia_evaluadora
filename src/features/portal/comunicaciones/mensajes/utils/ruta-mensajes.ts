import type { ChatSearch } from "@/features/comunicaciones/chat/api/schema"
import type { PortalMensajesSearch } from "@/features/portal/comunicaciones/api/schema"

/** La URL del portal llama `conversacion` a lo que el chat llama `canal`. */
export function aBusquedaChat({ conversacion, ...resto }: PortalMensajesSearch): ChatSearch {
  return { ...resto, canal: conversacion }
}

export function aBusquedaPortal({ canal, vista: _vista, invitacion: _i, accion: _a, colevabot: _c, moderacion: _m, reporte: _r, ...resto }: ChatSearch): PortalMensajesSearch {
  return { ...resto, conversacion: canal }
}
