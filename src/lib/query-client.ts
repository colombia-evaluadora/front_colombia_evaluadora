import { MutationCache } from "@tanstack/react-query"
import { toast } from "sonner"

import { OfflineAwareQueryClient } from "@/lib/offline/offline-query-client"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"
import { queryConfig } from "@/lib/react-query"

/**
 * Toda mutación que quedó en la cola sin red (`{ queued: true }`, ver `encolable`) avisa que se
 * guardó en el equipo, aunque la pantalla muestre su propio mensaje de éxito: así nadie cree que
 * ya llegó al servidor. Un solo toast a la vez (id fijo).
 */
const mutationCache = new MutationCache({
  onSuccess: (data) => {
    if (data && typeof data === "object" && (data as { queued?: boolean }).queued) {
      toast.info(QUEUED_MESSAGE, { id: "outbox-encolado" })
    }
  },
})

// `networkMode` híbrido por query (sin datos → falla rápido sin red; con
// datos → pausa y conserva lo guardado): `lib/offline/offline-query-client.ts`.
export const queryClient = new OfflineAwareQueryClient({ defaultOptions: queryConfig, mutationCache })
