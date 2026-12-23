import { useQuery, useQueryClient } from "@tanstack/react-query"

import { chatKeys } from "@/features/comunicaciones/chat/api/query-keys"
import { fetchComunicado } from "@/features/comunicaciones/chat/api/query/use-comunicado-query"
import { leerNotificacionesConversacion } from "@/features/notificaciones/api/mutations/leer-conversacion"
import { comunicadosGestionKey } from "@/features/comunicaciones/comunicados/api/comunicados-gestion"

/** Abrir el detalle lo marca leído en el back y deja leído su aviso de la campana. */
export function useComunicadoPortalQuery(id: number | undefined) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: chatKeys.comunicado(id ?? "none"),
    enabled: Boolean(id),
    retry: false,
    queryFn: async () => {
      const comunicado = await fetchComunicado(id as number)
      void queryClient.invalidateQueries({ queryKey: comunicadosGestionKey })
      void leerNotificacionesConversacion(id as number).then(() => queryClient.invalidateQueries({ queryKey: ["notificaciones"] }))
      return comunicado
    },
  })
}
