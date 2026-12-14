import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { completarAmpliarBitacora, completarBitacora } from "@/features/inicio/api/bitacora"
import { inicioKeys } from "@/features/inicio/api/query-keys"
import {
  toAmpliar,
  toContexto,
  toTarjetas,
  type AmpliarRow,
  type ContextoRow,
  type TarjetasRow,
} from "@/features/inicio/api/rows"
import type { FiltrosInicio, OrdenAmpliar } from "@/features/inicio/api/types/inicio"

export const BASE_INICIO = "/inicio"

/** Cuerpo de los filtros de la cabecera, en UPPER_SNAKE (`null` = Todos/Todas). */
export const toFiltrosBody = (f: FiltrosInicio) => ({
  ESTABLECIMIENTO: f.establecimiento,
  SEDE: f.sede,
  JORNADA: f.jornada,
  NIVEL_EDUCATIVO: f.nivelEducativo,
  GRADO_GRUPO: f.gradoGrupo,
  PERIODO: f.periodo,
})

const primera = <T>(rows: T[], url: string) => {
  const row = rows[0]
  if (row === undefined) throw new Error(`${url}: respuesta sin filas`)
  return row
}

export const fetchContextoInicio = () =>
  evalCol.getRows<ContextoRow>(`${BASE_INICIO}/contexto`).then((r) => toContexto(primera(r, "contexto")))

/** `GET /inicio/contexto`: saludo, rol y filtros de la cabecera del alcance de la persona. */
export function useContextoInicioQuery() {
  return useQuery({ queryKey: inicioKeys.contexto, queryFn: fetchContextoInicio, staleTime: Infinity })
}

export const fetchTarjetasInicio = async (filtros: FiltrosInicio) => {
  const row = primera(
    await evalCol.postRows<TarjetasRow>(`${BASE_INICIO}/tarjetas`, toFiltrosBody(filtros)),
    "tarjetas",
  )
  const [atencion, indicadores] = await Promise.all([
    completarBitacora(row.atencion, filtros.establecimiento),
    completarBitacora(row.indicadores, filtros.establecimiento),
  ])
  return toTarjetas({ ...row, atencion, indicadores })
}

/**
 * `POST /inicio/tarjetas`: las dos zonas con las tarjetas visibles en el orden de la persona.
 * Se calculan al abrir y con «Actualizar» (Regla 42): sin `refetchInterval` ni recarga al volver a la ventana.
 */
export function useTarjetasInicioQuery(filtros: FiltrosInicio, enabled = true) {
  return useQuery({
    enabled,
    queryKey: inicioKeys.lista(filtros),
    queryFn: () => fetchTarjetasInicio(filtros),
    placeholderData: (prev) => prev,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
}

export const fetchAmpliarTarjeta = (codigo: string, filtros: FiltrosInicio, orden: OrdenAmpliar, desc: boolean) =>
  evalCol
    .postRows<AmpliarRow>(`${BASE_INICIO}/tarjetas/${encodeURIComponent(codigo)}/ampliar`, {
      ...toFiltrosBody(filtros),
      ORDEN: orden,
      DESC: desc,
    })
    .then((r) =>
      completarAmpliarBitacora(primera(r, "ampliar"), filtros.establecimiento, orden, desc),
    )
    .then(toAmpliar)

/** `POST /inicio/tarjetas/:codigo/ampliar`: gráfica completa y tabla del panel Ampliar (Regla 48). */
export function useAmpliarTarjetaQuery(
  codigo: string | null,
  filtros: FiltrosInicio,
  orden: OrdenAmpliar,
  desc: boolean,
) {
  return useQuery({
    queryKey: inicioKeys.ampliar(codigo ?? "none", filtros, orden, desc),
    queryFn: () => fetchAmpliarTarjeta(codigo!, filtros, orden, desc),
    enabled: codigo != null,
    placeholderData: (prev) => prev,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
}
