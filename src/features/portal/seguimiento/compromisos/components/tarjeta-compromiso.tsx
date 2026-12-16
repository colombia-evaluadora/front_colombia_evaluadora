import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { CheckIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { BotonEnLinea } from "@/features/portal/seguimiento/components/boton-en-linea"
import { ChipEstado } from "@/features/portal/seguimiento/components/chip-estado"
import { DialogConfirmarSeguimiento } from "@/features/portal/seguimiento/components/dialog-confirmar-seguimiento"
import { TarjetaSeguimiento } from "@/features/portal/seguimiento/components/tarjeta-seguimiento"
import { useAceptarCompromiso } from "@/features/portal/seguimiento/compromisos/api/mutations/use-aceptar-compromiso"
import type { Compromiso } from "@/features/portal/seguimiento/compromisos/api/types"
import { TablaItemsCompromiso } from "@/features/portal/seguimiento/compromisos/components/tabla-items-compromiso"
import { CHIP_COMPROMISO, TITULO_COMPROMISO } from "@/features/portal/seguimiento/compromisos/utils/compromisos"
import { fechaOGuion } from "@/features/portal/seguimiento/utils/fechas"
import { avisarExito } from "@/features/portal/utils/avisos"

export function TarjetaCompromiso({ compromiso: c, matriculaId }: { compromiso: Compromiso; matriculaId: number }) {
  const { notify } = useNotify()
  const [aceptando, setAceptando] = useState(false)
  const aceptar = useAceptarCompromiso()
  const titulo = TITULO_COMPROMISO[c.tipo]

  return (
    <TarjetaSeguimiento
      titulo={titulo}
      chip={<ChipEstado {...CHIP_COMPROMISO[c.estado]} />}
      accion={
        c.puedeAceptar ? (
          <BotonEnLinea onClick={() => setAceptando(true)}>
            <CheckIcon data-icon="inline-start" />
            Acepto el compromiso
          </BotonEnLinea>
        ) : undefined
      }
      descripcion={`Registrado el ${fechaOGuion(c.fecha)}`}
    >
      <TablaItemsCompromiso items={c.items} />
      {c.fechaRevision ? <p className="text-sm">Fecha de revisión: {fechaOGuion(c.fechaRevision)}</p> : null}
      <DialogConfirmarSeguimiento
        open={aceptando}
        titulo={`Aceptar el ${titulo.toLowerCase()}`}
        accion="Acepto el compromiso"
        pending={aceptar.isPending}
        error={aceptar.error}
        onClose={() => {
          aceptar.reset()
          setAceptando(false)
        }}
        onConfirmar={() =>
          aceptar.mutate(
            { matriculaId, compromisoId: c.id },
            {
              onSuccess: () => {
                setAceptando(false)
                avisarExito(notify, "Compromiso aceptado.")
              },
              onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
            },
          )
        }
      >
        Al aceptar, el compromiso pasa a Vigente y sus ítems y plazos quedan en solo lectura. Esta acción no se puede
        deshacer.
      </DialogConfirmarSeguimiento>
    </TarjetaSeguimiento>
  )
}
