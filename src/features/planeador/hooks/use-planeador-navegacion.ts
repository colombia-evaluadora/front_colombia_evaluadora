import { useNavigate, useSearch } from "@tanstack/react-router"

import { todayDateOnly } from "@/features/academic-management/commons/utils/fechas"
import { planeadorRoute } from "@/router"

export interface UsePlaneadorNavegacionResult {
  /** `undefined` => se muestra el calendario. */
  actividadId: string | undefined
  setActividadId: (next: string | undefined) => void
  /** Día activo del rail (`?dia=`); ausente == hoy. */
  dia: string
  setDia: (next: string) => void
  /** `?modo=` en la URL: enlazable y sobrevive al refresh; ausente == "info". */
  panelMode: "info" | "grades" | "approval"
  /** Mismo comportamiento desde la card y desde el header del panel. */
  setMode: (actividadId: string, mode: "grades" | "approval") => void
}

/** Estado del Planeador que vive en la URL: actividad abierta, día del rail y modo del panel. */
export function usePlaneadorNavegacion(): UsePlaneadorNavegacionResult {
  const navigate = useNavigate()
  const search = useSearch({ from: planeadorRoute.id })

  // Cambiar de actividad resetea `modo` (vive suelto en la URL); `setMode` lo pisa en el mismo navigate.
  const setActividadId = (next: string | undefined) =>
    navigate({
      to: planeadorRoute.id,
      search: (prev) => ({ ...prev, actividad: next, modo: undefined }),
      replace: true,
    })
  const setDia = (next: string) =>
    navigate({ to: planeadorRoute.id, search: (prev) => ({ ...prev, dia: next }), replace: true })
  const setMode = (actividadId: string, mode: "grades" | "approval") =>
    navigate({
      to: planeadorRoute.id,
      search: (prev) => ({ ...prev, actividad: actividadId, modo: mode }),
      replace: true,
    })

  return {
    actividadId: search.actividad ?? undefined,
    setActividadId,
    dia: search.dia ?? todayDateOnly(),
    setDia,
    panelMode: search.modo ?? "info",
    setMode,
  }
}
