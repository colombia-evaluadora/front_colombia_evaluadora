import * as React from "react"

import { todayDateOnly } from "@/features/academic-management/commons/utils/fechas"
import {
  mesesVisibles,
  moverAncla,
  rangoVisible,
  type MesAnio,
  type RangoFechas,
  type VistaCalendario,
} from "@/features/planeador/lib/calendario-fechas"

export interface FiltrosCalendario {
  grupoId?: number
  asignaturaId?: number
  periodoId?: number
}

export interface PlaneadorCalendarioVista {
  vista: VistaCalendario
  setVista: (vista: VistaCalendario) => void
  /** Cualquier día de la semana o del mes visible. */
  ancla: string
  setAncla: (fecha: string) => void
  irHoy: () => void
  mover: (sentido: 1 | -1) => void
  rango: RangoFechas
  meses: MesAnio[]
  filtros: FiltrosCalendario
  setFiltros: (filtros: FiltrosCalendario) => void
  soloAsistenciasPendientes: boolean
  alternarAsistenciasPendientes: () => void
}

export interface PlaneadorCalendarioVistaInicial {
  vista?: VistaCalendario
  ancla?: string
  filtros?: FiltrosCalendario
}

/** Estado de pantalla del calendario (vista, ventana, filtros); lo demás se calcula al renderizar. `inicial` solo siembra el primer render. */
export function usePlaneadorCalendarioVista(inicial?: PlaneadorCalendarioVistaInicial): PlaneadorCalendarioVista {
  const [vista, setVista] = React.useState<VistaCalendario>(inicial?.vista ?? "semana")
  const [ancla, setAncla] = React.useState(() => inicial?.ancla ?? todayDateOnly())
  const [filtros, setFiltros] = React.useState<FiltrosCalendario>(inicial?.filtros ?? {})
  const [soloAsistenciasPendientes, setSoloPendientes] = React.useState(false)

  return {
    vista,
    setVista,
    ancla,
    setAncla,
    irHoy: () => setAncla(todayDateOnly()),
    mover: (sentido) => setAncla((actual) => moverAncla(vista, actual, sentido)),
    rango: rangoVisible(vista, ancla),
    meses: mesesVisibles(vista, ancla),
    filtros,
    setFiltros,
    soloAsistenciasPendientes,
    alternarAsistenciasPendientes: () => setSoloPendientes((v) => !v),
  }
}
