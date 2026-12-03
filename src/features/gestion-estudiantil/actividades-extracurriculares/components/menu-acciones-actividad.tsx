import { CheckCircleIcon, EyeIcon, PencilIcon, PersonAddIcon, ProhibitIcon } from "@/components/ui/icons"

import { AccionesFila, type AccionFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import type { ActividadRow } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { motivoSinInscripcion } from "@/features/gestion-estudiantil/actividades-extracurriculares/utils/formatos-actividad"

export type AccionActividad = "ver" | "inscribir" | "modificar" | "estado"

/** Las cuatro acciones de la fila (§6.1). */
export const ACCIONES_ACTIVIDAD = 4

interface Props {
  fila: ActividadRow
  onAccion: (accion: AccionActividad) => void
}

/**
 * Acciones de una fila del listado, guiadas por las banderas del backend: Ver detalle, Inscribir
 * (`puede_inscribir`), Modificar (`puede_editar`) e Inactivar/Activar (`puede_cambiar_estado`).
 */
export function MenuAccionesActividad({ fila: f, onAccion }: Props) {
  // Cupo completo o actividad terminada: Inscribir deshabilitado y el motivo en su tooltip.
  const sinInscripcion = f.esta_activa ? motivoSinInscripcion(f) : null
  const acciones: AccionFila[] = [
    { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => onAccion("ver") },
    {
      id: "inscribir",
      label: sinInscripcion ? `Inscribir: ${sinInscripcion.corto.toLowerCase()}` : "Inscribir",
      icon: <PersonAddIcon />,
      disabled: !f.puede_inscribir || sinInscripcion != null,
      onSelect: () => onAccion("inscribir"),
    },
    {
      id: "modificar",
      label: "Modificar",
      icon: <PencilIcon />,
      disabled: !f.puede_editar,
      onSelect: () => onAccion("modificar"),
    },
    {
      id: "estado",
      label: f.esta_activa ? "Inactivar" : "Activar",
      icon: f.esta_activa ? <ProhibitIcon /> : <CheckCircleIcon />,
      disabled: !f.puede_cambiar_estado,
      onSelect: () => onAccion("estado"),
    },
  ]
  return <AccionesFila etiqueta={`Acciones de la actividad ${f.nombre}`} acciones={acciones} />
}
