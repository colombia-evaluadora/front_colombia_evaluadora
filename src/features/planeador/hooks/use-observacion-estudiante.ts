import { useNotify } from "@/components/notice/notice-context"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"
import { getErrorMessage } from "@/lib/api-client"

import { useObservarEstudianteMutation } from "@/features/planeador/api/mutations/use-observar-estudiante"
import {
  useAgregarObservacionSoporteMutation,
  useQuitarObservacionSoporteMutation,
} from "@/features/planeador/api/mutations/use-observacion-soporte"

interface Opciones {
  /** Con `false` (guardado automático) un guardado normal no avisa. */
  avisarGuardado?: boolean
  /** Tras guardar la observación (el sheet se cierra aquí). */
  onObservado?: () => void
  onGuardado?: () => void
}

/** Observar y adjuntar/quitar evidencias de un estudiante: lo comparten el panel lateral y la tarjeta formativa. */
export function useObservacionEstudiante({ avisarGuardado = true, onObservado, onGuardado }: Opciones) {
  const { notify } = useNotify()

  const observar = useObservarEstudianteMutation({
    mutationConfig: {
      onSuccess: (result) => {
        if (result.queued) notify(QUEUED_MESSAGE, { variant: "info" })
        // Periodo cerrado: queda la vigente hasta que el coordinador apruebe.
        else if (result.solicitudPendiente)
          notify("Periodo cerrado: la corrección quedó como solicitud al coordinador.", { variant: "info" })
        else if (avisarGuardado) notify("Observación guardada.")
        onObservado?.()
        onGuardado?.()
      },
    },
  })
  const agregarEvidencia = useAgregarObservacionSoporteMutation({
    mutationConfig: {
      onSuccess: (pk) => {
        // `null` = quedó en la outbox: aparece al sincronizar; 0 = quedó en aprobación.
        if (pk == null) notify(QUEUED_MESSAGE, { variant: "info" })
        else if (pk === 0) notify("Periodo cerrado: la evidencia quedó como solicitud al coordinador.", { variant: "info" })
        onGuardado?.()
      },
    },
  })
  const quitarEvidencia = useQuitarObservacionSoporteMutation({
    mutationConfig: {
      onSuccess: (_r, vars) => {
        if (vars.motivo) notify("Periodo cerrado: el retiro quedó como solicitud al coordinador.", { variant: "info" })
        onGuardado?.()
      },
    },
  })
  const errorEvidencia = agregarEvidencia.error ?? quitarEvidencia.error

  function resetear() {
    observar.reset()
    agregarEvidencia.reset()
    quitarEvidencia.reset()
  }

  return {
    observar,
    agregarEvidencia,
    quitarEvidencia,
    errorEvidencia: errorEvidencia ? getErrorMessage(errorEvidencia) : null,
    resetear,
  }
}
