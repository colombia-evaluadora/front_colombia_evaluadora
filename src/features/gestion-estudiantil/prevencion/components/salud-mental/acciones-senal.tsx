import { CheckCircleIcon, ControlPointIcon, EyeIcon, PencilIcon } from "@/components/ui/icons"

import type { AccionFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import type { SenalSMRow } from "@/features/gestion-estudiantil/prevencion/api/types"

export type AccionSenalSM = "ver" | "valorar" | "atencion" | "cerrar"

/** Máximo de acciones por fila: Ver (sin Valorar disponible), Valorar, Registrar atención y Cerrar. */
export const ACCIONES_SALUD_MENTAL = 4

type Banderas = Pick<SenalSMRow, "puede_valorar" | "puede_atender" | "puede_cerrar">

/**
 * Acciones de una señal (G.8.SAL.3), habilitadas solo con las banderas del backend: en Por valorar la única
 * es Valorar (Regla 19). «Ver señal» aparece cuando Valorar no está disponible (Remitida, Cerrada o quien
 * solo consulta); si lo está, Valorar abre esa misma pantalla.
 */
export function accionesSenal(
  f: Banderas,
  etiquetaMenu: string,
  onAccion: (accion: AccionSenalSM) => void,
): { etiqueta: string; acciones: AccionFila[] } {
  const ver: AccionFila = { id: "ver", label: "Ver señal", icon: <EyeIcon />, onSelect: () => onAccion("ver") }
  return {
    etiqueta: etiquetaMenu,
    acciones: [
      ...(f.puede_valorar ? [] : [ver]),
      {
        id: "valorar",
        label: "Valorar",
        icon: <PencilIcon />,
        disabled: !f.puede_valorar,
        onSelect: () => onAccion("valorar"),
      },
      {
        id: "atencion",
        label: "Registrar atención",
        icon: <ControlPointIcon />,
        disabled: !f.puede_atender,
        onSelect: () => onAccion("atencion"),
      },
      {
        id: "cerrar",
        label: "Cerrar",
        icon: <CheckCircleIcon />,
        disabled: !f.puede_cerrar,
        onSelect: () => onAccion("cerrar"),
      },
    ],
  }
}

