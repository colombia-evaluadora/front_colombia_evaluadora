import { CalendarPlusIcon, EyeIcon, PencilIcon, ProhibitIcon } from "@/components/ui/icons"

import { AccionesFila, type AccionFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import type { EstadoSesion } from "@/features/gestion-estudiantil/convivencia/api/comite-types"

export type AccionSesion = "ver" | "modificar" | "modificar-convocatoria" | "cancelar" | "registrar"

/** Lo más que ofrece una fila: Ver detalle y las tres de una convocatoria. */
export const ACCIONES_SESION = 4

interface Props {
  numero: string | number | null
  estado?: EstadoSesion
  /** Modificar una sesión Realizada: lo decide el backend por fila (`puede_modificar_sesion`). */
  puedeModificar: boolean
  /** Modificar, cancelar o registrar una convocatoria: el permiso de gestionar el Comité. */
  puedeGestionar: boolean
  onAccion: (accion: AccionSesion) => void
}

/**
 * Acciones de una fila (G.2.COM.SES.2 y 2a): Ver detalle primero. Una Convocada ofrece Modificar, Registrar sesión
 * y Cancelar; una Realizada, Modificar. Las que no aplican quedan deshabilitadas, nunca ocultas.
 */
export function MenuAccionesSesion({ numero, estado, puedeModificar, puedeGestionar, onAccion }: Props) {
  const acciones: AccionFila[] = [{ id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => onAccion("ver") }]
  if (estado === "CONVOCADA") {
    acciones.push(
      { id: "modificar-convocatoria", label: "Modificar convocatoria", icon: <PencilIcon />, disabled: !puedeGestionar, onSelect: () => onAccion("modificar-convocatoria") },
      { id: "registrar", label: "Registrar sesión", icon: <CalendarPlusIcon />, disabled: !puedeGestionar, onSelect: () => onAccion("registrar") },
      { id: "cancelar", label: "Cancelar convocatoria", icon: <ProhibitIcon />, disabled: !puedeGestionar, onSelect: () => onAccion("cancelar") },
    )
  } else {
    acciones.push({ id: "modificar", label: "Modificar", icon: <PencilIcon />, disabled: !puedeModificar, onSelect: () => onAccion("modificar") })
  }
  return <AccionesFila etiqueta={numero != null ? `Acciones de la sesión ${numero}` : "Acciones de la convocatoria"} acciones={acciones} />
}
