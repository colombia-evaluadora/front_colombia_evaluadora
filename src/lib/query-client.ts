import { MutationCache } from "@tanstack/react-query"

import { avisar } from "@/lib/avisar"
import { OfflineAwareQueryClient } from "@/lib/offline/offline-query-client"
import { avisoColaReciente, QUEUED_MESSAGE } from "@/lib/offline/outbox/aviso-cola"
import { queryConfig } from "@/lib/react-query"

/**
 * Toda mutación que quedó en la cola sin red (`{ queued: true }`, ver `encolable`) avisa que se
 * guardó en el equipo, aunque la pantalla muestre su propio mensaje de éxito: así nadie cree que
 * ya llegó al servidor.
 */
const mutationCache = new MutationCache({
  onSuccess: (data) => {
    if (data && typeof data === "object" && (data as { queued?: boolean }).queued) {
      // Espera a que la pantalla muestre su aviso (va después de este callback): si ya avisó, no se repite.
      setTimeout(() => {
        if (!avisoColaReciente()) avisar(QUEUED_MESSAGE, { variant: "info" })
      }, 300)
    }
  },
})

// `networkMode` híbrido por query (sin datos → falla rápido sin red; con
// datos → pausa y conserva lo guardado): `lib/offline/offline-query-client.ts`.
export const queryClient = new OfflineAwareQueryClient({ defaultOptions: queryConfig, mutationCache })
