import type { AccionFila } from "@/components/acciones-fila"
import { CheckIcon, CopyIcon, EyeIcon, PencilIcon, PowerIcon, TrashIcon } from "@/components/ui/icons"

import type { ReporteResumen } from "@/features/configuracion-reportes/api/types-reportes-externos"

export interface AccionesReporte {
  onVer: (r: ReporteResumen) => void
  onActivar: (r: ReporteResumen) => void
  onNuevaVersion: (r: ReporteResumen) => void
  onInactivar: (r: ReporteResumen) => void
  onEliminar: (r: ReporteResumen) => void
}

/** Motivo del Inactivar deshabilitado: el back no da la causa en la fila (`puede_inactivar`), así que no se inventa una. */
export const MOTIVO_NO_INACTIVABLE = "Este reporte no se puede inactivar."

/** Acciones de la fila según el estado (R.3.REP.2 y 3); cada una se habilita con el `puede_*` de la fila. */
export function accionesDeReporte(r: ReporteResumen, a: AccionesReporte): AccionFila[] {
  const ver: AccionFila = { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => a.onVer(r) }
  if (r.estado === "BORRADOR") {
    return [
      ver,
      { id: "modificar", label: "Modificar", icon: <PencilIcon />, disabled: !r.puedeModificar, onSelect: () => a.onVer(r) },
      { id: "activar", label: "Activar", icon: <CheckIcon />, disabled: !r.puedeActivar, onSelect: () => a.onActivar(r) },
      {
        id: "eliminar",
        label: "Eliminar",
        icon: <TrashIcon />,
        destructiva: true,
        disabled: !r.puedeEliminar,
        motivo: r.puedeEliminar ? null : "Solo se elimina un reporte que nunca se generó.",
        onSelect: () => a.onEliminar(r),
      },
    ]
  }
  if (r.estado === "ACTIVO") {
    return [
      ver,
      {
        id: "nueva-version",
        label: "Nueva versión",
        icon: <CopyIcon />,
        disabled: !r.puedeNuevaVersion,
        motivo: r.puedeNuevaVersion ? null : "Ya hay una versión en Borrador de este reporte.",
        onSelect: () => a.onNuevaVersion(r),
      },
      {
        id: "inactivar",
        label: "Inactivar",
        icon: <PowerIcon />,
        disabled: !r.puedeInactivar,
        motivo: r.puedeInactivar ? null : MOTIVO_NO_INACTIVABLE,
        onSelect: () => a.onInactivar(r),
      },
    ]
  }
  return [ver]
}
