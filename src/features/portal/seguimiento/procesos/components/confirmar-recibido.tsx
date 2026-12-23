import { useState, type ReactNode } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { CheckIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { BotonEnLinea } from "@/features/portal/seguimiento/components/boton-en-linea"
import { DialogConfirmarSeguimiento } from "@/features/portal/seguimiento/components/dialog-confirmar-seguimiento"
import type { ReciboNotificacion } from "@/features/portal/seguimiento/procesos/api/types"
import { useConfirmarNotificacion } from "@/features/portal/seguimiento/procesos/api/mutations/use-confirmar-notificacion"
import { fechaOGuion } from "@/features/portal/seguimiento/utils/fechas"
import { avisarExito } from "@/features/portal/utils/avisos"

/** «Confirmar recibido» de una comunicación; confirmada, «Recibido el dd/mm/aaaa». Pide confirmación: no se deshace. */
export function ConfirmarRecibido({
  matriculaId,
  recibo,
  titulo,
  efecto,
}: {
  matriculaId: number
  recibo: ReciboNotificacion
  titulo: string
  efecto: ReactNode
}) {
  const { notify } = useNotify()
  const [abierto, setAbierto] = useState(false)
  const confirmar = useConfirmarNotificacion()

  const { notificacionId, puedeConfirmar, recibidoEl } = recibo
  if (!puedeConfirmar || notificacionId == null) {
    return recibidoEl ? <span className="text-sm">Recibido el {fechaOGuion(recibidoEl)}</span> : null
  }

  return (
    <>
      <BotonEnLinea size="sm" onClick={() => setAbierto(true)}>
        <CheckIcon data-icon="inline-start" />
        Confirmar recibido
      </BotonEnLinea>
      <DialogConfirmarSeguimiento
        open={abierto}
        titulo={titulo}
        accion="Confirmar recibido"
        pending={confirmar.isPending}
        error={confirmar.error}
        onClose={() => {
          confirmar.reset()
          setAbierto(false)
        }}
        onConfirmar={() =>
          confirmar.mutate(
            { matriculaId, notificacionId },
            {
              onSuccess: () => {
                setAbierto(false)
                avisarExito(notify, "Recepción confirmada.")
              },
              onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
            },
          )
        }
      >
        {efecto}
      </DialogConfirmarSeguimiento>
    </>
  )
}
