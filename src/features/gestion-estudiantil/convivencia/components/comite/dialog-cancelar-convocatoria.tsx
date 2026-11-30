import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ProhibitIcon, XIcon } from "@/components/ui/icons"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"

import { IconoCarga } from "@/features/gestion-estudiantil/commons/components/icono-carga"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { errorLargo } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import type { SesionFila } from "@/features/gestion-estudiantil/convivencia/api/comite-types"
import { useCancelarConvocatoriaMutation } from "@/features/gestion-estudiantil/convivencia/api/mutations/comite"
import { dia } from "@/features/gestion-estudiantil/convivencia/utils/comite"

const MOTIVO = { min: 10, max: 300 } as const

interface Props {
  convocatoria: SesionFila | null
  onClose: () => void
}

/** Cancelar la convocatoria (G.2.COM.SES.7): motivo de 10 a 300 caracteres; no se puede deshacer. */
export function DialogCancelarConvocatoria({ convocatoria, onClose }: Props) {
  const { notify } = useNotify()
  const [motivo, setMotivo] = useState("")
  const [intento, setIntento] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const mut = useCancelarConvocatoriaMutation()

  const cerrar = () => {
    setMotivo("")
    setIntento(false)
    setError(null)
    onClose()
  }

  const errorMotivo = intento ? errorLargo(motivo, MOTIVO.min, MOTIVO.max, "El motivo") : undefined

  async function cancelar() {
    setIntento(true)
    setError(null)
    if (!convocatoria || errorLargo(motivo, MOTIVO.min, MOTIVO.max, "El motivo")) return
    try {
      await mut.mutateAsync({ sesionId: convocatoria.id, MOTIVO: motivo.trim() })
      notify("Convocatoria cancelada.", { variant: "success" })
      cerrar()
    } catch (e) {
      setError(e)
    }
  }

  return (
    <Dialog open={convocatoria != null} onOpenChange={(open) => !open && !mut.isPending && cerrar()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cancelar la convocatoria{convocatoria ? ` del ${formatFecha(dia(convocatoria.fecha))}` : ""}</DialogTitle>
          <DialogDescription>La convocatoria queda en solo lectura y se avisa a los integrantes con usuario. No se puede deshacer.</DialogDescription>
        </DialogHeader>
        <ErrorNoticeBanner error={error} />
        <TextoLargo
          id="cancelar-convocatoria-motivo"
          label="Motivo de la cancelación"
          required
          rows={3}
          max={MOTIVO.max}
          value={motivo}
          error={errorMotivo}
          onChange={setMotivo}
        />
        <DialogFooter className="sm:items-center">
          <p className="text-xs text-muted-foreground sm:mr-auto">Los campos marcados con * son obligatorios</p>
          <DialogClose render={<Button variant="outline" color="neutral" size="sm" type="button" disabled={mut.isPending} />}>
            <XIcon data-icon="inline-start" />
            Volver
          </DialogClose>
          <Button size="sm" type="button" color="destructive" disabled={mut.isPending} onClick={cancelar}>
            <IconoCarga cargando={mut.isPending}>
              <ProhibitIcon data-icon="inline-start" />
            </IconoCarga>
            Cancelar convocatoria
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
