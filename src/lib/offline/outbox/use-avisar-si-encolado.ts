import { useNotify } from "@/components/notice/notice-context"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"

/**
 * Para los hooks de mutación que envuelven escrituras `encolable`: si el resultado quedó en la
 * cola, reemplaza el aviso de éxito del llamador («Caso creado…») por el de la cola. Se llama
 * DESPUÉS del `onSuccess` del llamador (un aviso por pantalla: el último gana). Un llamador que
 * navega con `queueNotice` muestra su mensaje en la pantalla de destino; el cambio igual figura en
 * «Cambios sin conexión».
 */
export function useAvisarSiEncolado() {
  const { notify } = useNotify()
  return (resultado: unknown) => {
    if (resultado && typeof resultado === "object" && (resultado as { queued?: boolean }).queued) {
      notify(QUEUED_MESSAGE, { variant: "success" })
    }
  }
}
