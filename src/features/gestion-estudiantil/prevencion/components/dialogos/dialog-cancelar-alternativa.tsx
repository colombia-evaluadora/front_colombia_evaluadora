import { useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { ProhibitIcon } from "@/components/ui/icons"

import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import { enfocarPrimerError, errorLargo } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import { useCancelarAlternativa } from "@/features/gestion-estudiantil/prevencion/api/mutations/alternativa"

const MOTIVO_MIN = 5
const MOTIVO_MAX = 200

interface Props {
  valoracionId: number
  estudianteNombre: string
  alternativa: string
  onClose: () => void
}

/** Cancelar la alternativa acordada (G.8.VAL.10) con motivo de 5 a 200 caracteres; después se puede acordar otra. */
export function DialogCancelarAlternativa({ valoracionId, estudianteNombre, alternativa, onClose }: Props) {
  const { notify } = useNotify()
  const s = useEstadoDialogo()
  const [motivo, setMotivo] = useState("")
  const mut = useCancelarAlternativa({
    mutationConfig: {
      onSuccess: () => {
        notify("Alternativa cancelada.", { variant: "success" })
        onClose()
      },
      onError: (e: Error) => s.setError(e),
    },
  })
  const error = errorLargo(motivo, MOTIVO_MIN, MOTIVO_MAX, "El motivo")

  return (
    <DialogoOperacionShell
      titulo={`Cancelar la alternativa — ${estudianteNombre}`}
      resumen={<span>Alternativa acordada: {alternativa}</span>}
      onClose={onClose}
      error={s.error}
      pending={mut.isPending}
      cancelarLabel="Volver"
      confirmar={{
        label: "Cancelar la alternativa",
        color: "destructive",
        icon: <ProhibitIcon data-icon="inline-start" />,
        onClick: () => {
          s.setIntento(true)
          s.setError(null)
          if (error) {
            enfocarPrimerError()
            return
          }
          mut.mutate({ id: valoracionId, MOTIVO: motivo })
        },
      }}
    >
      <TextoLargo
        id="alternativa-cancelar-motivo"
        label="Motivo"
        required
        max={MOTIVO_MAX}
        value={motivo}
        error={s.intento ? error : undefined}
        descripcion={`Entre ${MOTIVO_MIN} y ${MOTIVO_MAX} caracteres.`}
        onChange={setMotivo}
      />
    </DialogoOperacionShell>
  )
}
