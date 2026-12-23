import { useState } from "react"

import { FichaDatos } from "@/components/ficha-datos"
import { useNotify } from "@/components/notice/notice-context"
import { ProhibitIcon } from "@/components/ui/icons"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"

import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { TextoLargo } from "@/features/gestion-estudiantil/commons/components/texto-largo"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { enfocarPrimerError } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import { useAnularSesion } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/mutations/actividades"
import type { SesionRow } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { formatHoras } from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/formatos-actividad"

const MOTIVO_MAX = 500

interface Props {
  actividadNombre: string
  servicioSocial: boolean
  sesion: SesionRow
  onClose: () => void
}

/** Anular una sesión con motivo (Regla 3): se conserva en la lista como anulada y no se puede deshacer. */
export function DialogoAnularSesion({ actividadNombre, servicioSocial, sesion, onClose }: Props) {
  const { notify } = useNotify()
  const s = useEstadoDialogo()
  const [motivo, setMotivo] = useState("")
  const mut = useAnularSesion({
    mutationConfig: {
      onSuccess: (r) => {
        notify(r?.queued ? QUEUED_MESSAGE : "Sesión anulada.", { variant: "success" })
        onClose()
      },
      onError: (e: Error) => s.setError(e),
    },
  })

  return (
    <DialogoOperacionShell
      titulo={`Anular sesión — ${actividadNombre}`}
      onClose={onClose}
      error={s.error}
      pending={mut.isPending}
      confirmar={{
        label: "Anular",
        icon: <ProhibitIcon data-icon="inline-start" />,
        color: "destructive",
        onClick: () => {
          s.setIntento(true)
          s.setError(null)
          if (!motivo.trim()) return enfocarPrimerError()
          mut.mutate({ id: sesion.id, MOTIVO: motivo })
        },
      }}
    >
      <FichaDatos
        datos={[
          { etiqueta: "Fecha", valor: formatFecha(sesion.fecha) },
          { etiqueta: "Duración (horas)", valor: formatHoras(sesion.duracion_horas) },
          { etiqueta: "Asistentes", valor: String(sesion.asistentes) },
        ]}
      />
      <p className="text-sm">
        La sesión seguirá en la lista como anulada{servicioSocial ? " y sus horas dejarán de sumar al servicio social" : ""}. No se
        puede deshacer.
      </p>
      <TextoLargo
        id="anular-sesion-motivo"
        label="Motivo"
        required
        max={MOTIVO_MAX}
        value={motivo}
        onChange={setMotivo}
        error={s.intento && !motivo.trim() ? "El motivo es obligatorio." : undefined}
      />
    </DialogoOperacionShell>
  )
}
