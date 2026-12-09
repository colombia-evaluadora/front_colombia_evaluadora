import { useSearch } from "@tanstack/react-router"

import { useActividadesMiasQuery } from "@/features/planeador/api/query/use-actividades-mias-query"
import type { ActividadTabPair } from "@/features/planeador/api/query/use-actividades-tabs-query"
import { usePlaneadorSaltoDia } from "@/features/planeador/hooks/use-planeador-salto-dia"
import { planeadorRoute } from "@/router"

interface Params {
  /** Pares del nivel elegido (`undefined` = sin pestañas). */
  pares: ActividadTabPair[] | undefined
  nivelId: number | undefined
  buscar: string | undefined
  estadosQuery: string | undefined
  instrumento: number | undefined
  dia: string
  setDia: (dia: string) => void
}

/** Listado del rail para el día activo, con el salto al día ocupado más cercano cuando cambian los filtros. */
export function usePlaneadorRailDatos({ pares, nivelId, buscar, estadosQuery, instrumento, dia, setDia }: Params) {
  const search = useSearch({ from: planeadorRoute.id })
  // `search`/`estados`/`instrumento` se filtran en el servidor.
  const consulta = useActividadesMiasQuery({
    search: buscar,
    estados: estadosQuery,
    instrumento,
    size: 50,
    offset: 0,
    dia,
    gradoAsignaturaPares: pares,
  })
  usePlaneadorSaltoDia({
    resultado: consulta.data,
    esPlaceholder: consulta.isPlaceholderData,
    filtros: [buscar, estadosQuery, instrumento, nivelId, search.sede, search.ano, search.jornada, search.docente],
    dia,
    setDia,
  })
  return {
    actividades: consulta.data?.rows ?? [],
    diaAnterior: consulta.data?.diaAnterior ?? null,
    diaSiguiente: consulta.data?.diaSiguiente ?? null,
    isPending: consulta.isPending,
    isError: consulta.isError,
    error: consulta.error,
    refetch: consulta.refetch,
    actualizadoEn: consulta.dataUpdatedAt,
  }
}
