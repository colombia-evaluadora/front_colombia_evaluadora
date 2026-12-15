import { useState } from "react"

import { todayDateOnly } from "@/features/academic-management/commons/utils/fechas"
import type {
  FiltrosCalendario,
  PlaneadorCalendarioVista,
} from "@/features/planeador/hooks/use-planeador-calendario-vista"
import { mesesVisibles, moverAncla, rangoVisible } from "@/features/planeador/lib/calendario-fechas"
import { portalAgendaRoute } from "@/router"

/** Estado del calendario de la agenda del portal: vista y fecha viven en la URL (`?vista=&fecha=`). */
export function useAgendaCalendarioVista(): PlaneadorCalendarioVista {
  const { vista = "semana", fecha } = portalAgendaRoute.useSearch()
  const navigate = portalAgendaRoute.useNavigate()
  const [filtros, setFiltros] = useState<FiltrosCalendario>({})
  const ancla = fecha ?? todayDateOnly()
  const cambiar = (cambio: { vista?: "semana" | "mes"; fecha?: string }) =>
    navigate({ search: (prev) => ({ ...prev, ...cambio }), replace: true })

  return {
    vista,
    setVista: (v) => cambiar({ vista: v }),
    ancla,
    setAncla: (f) => cambiar({ fecha: f }),
    irHoy: () => cambiar({ fecha: undefined }),
    mover: (sentido) => cambiar({ fecha: moverAncla(vista, ancla, sentido) }),
    rango: rangoVisible(vista, ancla),
    meses: mesesVisibles(vista, ancla),
    filtros,
    setFiltros,
    soloAsistenciasPendientes: false,
    alternarAsistenciasPendientes: () => {},
  }
}
