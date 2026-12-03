import { FichaDatos } from "@/components/ficha-datos"
import { useNotify } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { CheckCircleIcon, ProhibitIcon } from "@/components/ui/icons"
import { QUEUED_MESSAGE } from "@/lib/offline/outbox/engine"

import { DialogoOperacionShell } from "@/features/gestion-estudiantil/commons/components/dialogo-operacion-shell"
import { useEstadoDialogo } from "@/features/gestion-estudiantil/commons/hooks/use-estado-dialogo"
import { abreviarPersona } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { useCambiarEstadoActividad } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/mutations/actividades"
import type { ActividadResumen } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { ESTADO_ACTIVIDAD_COLOR } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/ui-mappings"
import { avisarExito } from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/avisos"

/** Inactivar [Actividad] (con sus datos y el texto de la especificación) o Activar (confirmación simple). */
export function DialogoEstadoActividad({ actividad: a, onClose }: { actividad: ActividadResumen; onClose: () => void }) {
  const { notify } = useNotify()
  const s = useEstadoDialogo()
  const inactivar = a.esta_activa
  const mut = useCambiarEstadoActividad({
    mutationConfig: {
      onSuccess: (r) => {
        avisarExito(notify, r?.queued ? QUEUED_MESSAGE : inactivar ? "Actividad inactivada." : "Actividad activada.")
        onClose()
      },
      onError: (e: Error) => s.setError(e),
    },
  })

  return (
    <DialogoOperacionShell
      sinCampos
      titulo={`${inactivar ? "Inactivar" : "Activar"} ${a.nombre}`}
      onClose={onClose}
      error={s.error}
      pending={mut.isPending}
      confirmar={{
        label: inactivar ? "Inactivar" : "Activar",
        icon: inactivar ? <ProhibitIcon data-icon="inline-start" /> : <CheckCircleIcon data-icon="inline-start" />,
        color: inactivar ? "destructive" : undefined,
        onClick: () => {
          s.setError(null)
          mut.mutate({ id: a.id, ESTADO: inactivar ? "INACTIVA" : "ACTIVA" })
        },
      }}
    >
      {inactivar && (
        <FichaDatos
          datos={[
            { etiqueta: "Tipo", valor: a.tipo_nombre },
            { etiqueta: "Grados", valor: a.grados_texto || "—" },
            { etiqueta: "Responsable", valor: abreviarPersona(a.responsable_nombre) },
            {
              etiqueta: "Estado",
              valor: (
                <Badge variant="soft" color={ESTADO_ACTIVIDAD_COLOR.ACTIVA}>
                  Activa
                </Badge>
              ),
            },
          ]}
        />
      )}
      <p className="text-sm">
        {inactivar
          ? `Se inactivará la actividad ${a.nombre}, que tiene ${a.inscritos} ${a.inscritos === 1 ? "estudiante inscrito" : "estudiantes inscritos"}.`
          : `Se activará la actividad ${a.nombre}; volverá a recibir inscripciones y sesiones.`}
      </p>
    </DialogoOperacionShell>
  )
}
