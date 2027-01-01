import { TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircleIcon, PencilIcon, ProhibitIcon } from "@/components/ui/icons"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import type { ActividadDetalle } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { ESTADO_ACTIVIDAD_COLOR } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/ui-mappings"

export type PestanaActividad = "participantes" | "sesiones"

interface Props {
  actividad: ActividadDetalle
  onVolver: () => void
  onModificar: () => void
  onEstado: () => void
}

/**
 * Cabecera de la actividad (G.5.ACT.DET.1): nombre con badges de tipo y estado, Modificar (secundario) y un ⋮
 * con Inactivar o Activar. «Inscribir estudiante» y «Nueva sesión» van en la línea de la tabla de su pestaña.
 */
export function EncabezadoActividad({ actividad: a, onVolver, onModificar, onEstado }: Props) {
  return (
    <TableScreenHeader>
      <TableScreenTitle
        ruta="Actividades"
        onVolver={onVolver}
        action={
          <div className="flex shrink-0 items-center gap-2">
            <Button size="sm" type="button" variant="outline" color="neutral" disabled={!a.puede_editar} onClick={onModificar}>
              <PencilIcon data-icon="inline-start" />
              Modificar
            </Button>
            <AccionesFila
              modo="menu"
              etiqueta={`Acciones de la actividad ${a.nombre}`}
              acciones={[
                {
                  id: "estado",
                  label: a.esta_activa ? "Inactivar" : "Activar",
                  icon: a.esta_activa ? <ProhibitIcon /> : <CheckCircleIcon />,
                  disabled: !a.puede_cambiar_estado,
                  onSelect: onEstado,
                },
              ]}
            />
          </div>
        }
      >
        <span className="inline-flex flex-wrap items-center gap-2">
          {a.nombre}
          <Badge variant="soft" color="primary">
            {a.tipo_nombre}
          </Badge>
          <Badge variant="soft" color={ESTADO_ACTIVIDAD_COLOR[a.esta_activa ? "ACTIVA" : "INACTIVA"]}>
            {a.esta_activa ? "Activa" : "Inactiva"}
          </Badge>
        </span>
      </TableScreenTitle>
      <NoticeOutlet className="mx-(--screen-spacing) my-4" />
    </TableScreenHeader>
  )
}
