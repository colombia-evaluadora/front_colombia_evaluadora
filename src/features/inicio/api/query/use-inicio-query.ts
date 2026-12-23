import { queryOptions, useQueries, useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { completarAmpliarBitacora, completarBitacora } from "@/features/inicio/api/bitacora"
import { inicioKeys } from "@/features/inicio/api/query-keys"
import {
  toAmpliar,
  toContexto,
  toListaTarjetas,
  toTarjeta,
  toTarjetas,
  type AmpliarRow,
  type ContextoRow,
  type ListaTarjetasRow,
  type TarjetaCalculoRow,
  type TarjetasRow,
} from "@/features/inicio/api/rows"
import type { FiltrosInicio, OrdenAmpliar } from "@/features/inicio/api/types/inicio"
import { perfilActivo } from "@/features/navigation/lib/perfil"
import { crearLimitador } from "@/features/inicio/lib/limitador"

export const BASE_INICIO = "/inicio"

/** Cuerpo de los filtros de la cabecera, en UPPER_SNAKE (`null` = Todos/Todas). */
export const toFiltrosBody = (f: FiltrosInicio) => ({
  ...perfilBody(),
  ESTABLECIMIENTO: f.establecimiento,
  SEDE: f.sede,
  JORNADA: f.jornada,
  NIVEL_EDUCATIVO: f.nivelEducativo,
  GRADO_GRUPO: f.gradoGrupo,
  PERIODO: f.periodo,
  // Solo en las zonas por estudiante del portal: los demás roles no declaran MATRICULA en el endpoint.
  ...(f.matricula != null ? { MATRICULA: f.matricula } : {}),
})

/** Perfil activo de una cuenta con dos perfiles (contrato §10); sin él el back decide por los roles. */
export const perfilBody = () => {
  const perfil = perfilActivo()
  return perfil ? { PERFIL: perfil } : {}
}

export const perfilQuery = () => {
  const perfil = perfilActivo()
  return perfil ? `?PERFIL=${perfil}` : ""
}

const primera = <T>(rows: T[], url: string) => {
  const row = rows[0]
  if (row === undefined) throw new Error(`${url}: respuesta sin filas`)
  return row
}

export const fetchContextoInicio = () =>
  evalCol.getRows<ContextoRow>(`${BASE_INICIO}/contexto${perfilQuery()}`).then((r) => toContexto(primera(r, "contexto")))

/** `GET /inicio/contexto`: saludo, rol y filtros de la cabecera del alcance de la persona. */
export function useContextoInicioQuery() {
  return useQuery({ queryKey: inicioKeys.contexto(), queryFn: fetchContextoInicio, staleTime: Infinity })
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

export const fetchListaTarjetasInicio = async (filtros: FiltrosInicio) =>
  toListaTarjetas(
    primera(await evalCol.postRows<ListaTarjetasRow>(`${BASE_INICIO}/tarjetas/lista`, toFiltrosBody(filtros)), "tarjetas/lista"),
  )

/**
 * `POST /inicio/tarjetas/lista`: las dos zonas con las tarjetas visibles en el orden de la persona, sin calcular.
 * Se piden al abrir y con «Actualizar» (Regla 42): sin `refetchInterval` ni recarga al volver a la ventana.
 */
export function useListaTarjetasInicioQuery(filtros: FiltrosInicio, enabled = true) {
  return useQuery({
    enabled,
    queryKey: inicioKeys.lista(filtros),
    queryFn: () => fetchListaTarjetasInicio(filtros),
    placeholderData: (prev) => prev,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
}

// El query-service atiende pocas consultas a la vez (bulkhead de 8, compartido por todos): más en paralelo darían 503.
const calcularTarjeta = crearLimitador(4)

export const fetchTarjetaInicio = (codigo: string, filtros: FiltrosInicio) =>
  calcularTarjeta(async () => {
    const row = primera(
      await evalCol.postRows<TarjetaCalculoRow>(
        `${BASE_INICIO}/tarjetas/${encodeURIComponent(codigo)}/calculo`,
        toFiltrosBody(filtros),
      ),
      "tarjeta",
    )
    const [tarjeta] = await completarBitacora([row.tarjeta], filtros.establecimiento)
    return toTarjeta(tarjeta)
  })

const tarjetaInicioQuery = (codigo: string, filtros: FiltrosInicio) =>
  queryOptions({
    queryKey: inicioKeys.tarjeta(codigo, filtros),
    queryFn: () => fetchTarjetaInicio(codigo, filtros),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })

/**
 * `POST /inicio/tarjetas/:codigo/calculo`, una consulta por tarjeta: cada una aparece en cuanto llega, sin esperar
 * a las demás ni sumar sus tiempos en una sola consulta (que en el territorio pasaba del límite del servidor).
 */
export function useTarjetasInicioQueries(tarjetas: { codigo: string; filtros: FiltrosInicio }[]) {
  return useQueries({ queries: tarjetas.map(({ codigo, filtros }) => tarjetaInicioQuery(codigo, filtros)) })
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
