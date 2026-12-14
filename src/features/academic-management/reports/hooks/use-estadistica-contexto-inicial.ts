import * as React from "react"

import type { EstadisticaSearch } from "@/features/academic-management/reports/api/schema"
import type { OpcionesEstadistica } from "@/features/academic-management/reports/hooks/use-estadistica-opciones"
import type { ContextoEstadistica } from "@/features/academic-management/reports/hooks/use-estadistica-search"

/** Resuelve sola la cascada cuando no hay nada que elegir: única sede, año actual y jornada en curso (o única). */
export function useEstadisticaContextoInicial(
  opciones: OpcionesEstadistica,
  search: EstadisticaSearch,
  setContexto: (cambios: ContextoEstadistica) => void,
) {
  const { sedes, anio, jornadas } = search
  const sedeUnica = opciones.sedes.length === 1 ? opciones.sedes[0].id : undefined
  const anioActual = (opciones.anios.find((a) => a.extra.es_actual === true) ?? opciones.anios[0])?.id
  const jornadaActual = (
    opciones.jornadas.find((j) => j.extra.en_curso === true) ?? (opciones.jornadas.length === 1 ? opciones.jornadas[0] : undefined)
  )?.id

  React.useEffect(() => {
    if (sedes == null && sedeUnica != null) setContexto({ sedes: [sedeUnica], anio, jornadas })
    else if (anio == null && anioActual != null) setContexto({ sedes, anio: anioActual, jornadas })
    else if (jornadas == null && jornadaActual != null) setContexto({ sedes, anio, jornadas: [jornadaActual] })
  }, [sedes, anio, jornadas, sedeUnica, anioActual, jornadaActual, setContexto])
}
