import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import { toPaginated } from "@/lib/pagination"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import {
  toContexto,
  toCronograma,
  toParametros,
  toProtocolo,
  toProtocoloResumen,
  type ContextoRow,
  type CronogramaRow,
  type ParametrosRow,
  type ProtocoloDetalleRow,
  type ProtocoloRow,
} from "@/features/evaluacion-desempeno/api/rows"
import type { ProtocolosParams } from "@/features/evaluacion-desempeno/api/types"

/** Prefijo del módulo dentro de eval-col. */
export const BASE_DESEMPENO = "/evaluacion-desempeno"

export const fetchContextoDesempeno = () => evalCol.getRow<ContextoRow>(`${BASE_DESEMPENO}/contexto`).then(toContexto)

/** Funciones de la persona en el módulo: arma las pestañas y decide qué se edita y qué solo se consulta. */
export function useContextoDesempenoQuery() {
  return useQuery({ queryKey: desempenoKeys.contexto, queryFn: fetchContextoDesempeno, staleTime: 5 * 60_000 })
}

/** Filtros del listado de protocolos; exportado para que lo reuse la exportación si llega. */
export const toProtocolosBody = (p: ProtocolosParams) => ({
  BUSCAR: p.buscar.trim(),
  ESTADO: p.estado ? [p.estado] : [],
  PAGE_INDEX: p.page,
  PAGE_SIZE: p.pageSize,
})

export const fetchProtocolos = (p: ProtocolosParams) =>
  evalCol
    .postRows<ProtocoloRow>(`${BASE_DESEMPENO}/protocolos/query`, toProtocolosBody(p))
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toProtocoloResumen }))

/** `POST /protocolos/query` (D.5.PRO.1). */
export function useProtocolosQuery(params: ProtocolosParams) {
  return useQuery({
    queryKey: desempenoKeys.protocolos.lista(params),
    queryFn: () => fetchProtocolos(params),
    placeholderData: (prev) => prev,
  })
}

/** Opciones del combo «Protocolo de evaluación» del cronograma: los activos, sin paginar. */
export function useProtocolosActivosQuery() {
  return useProtocolosQuery({ buscar: "", estado: "ACTIVO", page: 0, pageSize: 100 })
}

export const fetchProtocolo = (id: number) =>
  evalCol.getRow<ProtocoloDetalleRow>(`${BASE_DESEMPENO}/protocolos/${id}`).then(toProtocolo)

/** `GET /protocolos/:id` con sus competencias (D.5.PRO.2). */
export function useProtocoloQuery(id: number | null) {
  return useQuery({
    queryKey: desempenoKeys.protocolos.detalle(id ?? "none"),
    queryFn: () => fetchProtocolo(id!),
    enabled: id != null,
  })
}

export const fetchCronograma = (anio: number, calendario: string) =>
  evalCol
    .getRow<CronogramaRow>(`${BASE_DESEMPENO}/cronogramas?ANIO=${anio}&CALENDARIO=${encodeURIComponent(calendario)}`)
    .then(toCronograma)

/** `GET /cronogramas?ANIO=&CALENDARIO=` (D.5.CRO.1): el vigente o en borrador; sin cronograma llega vacío. */
export function useCronogramaQuery(anio: number, calendario: string) {
  return useQuery({
    queryKey: desempenoKeys.cronograma(anio, calendario),
    queryFn: () => fetchCronograma(anio, calendario),
    enabled: anio > 0 && Boolean(calendario),
  })
}

export const fetchParametros = () => evalCol.getRow<ParametrosRow>(`${BASE_DESEMPENO}/parametros`).then(toParametros)

/** `GET /parametros` (D.5.PAR.1): registro único de la instalación. */
export function useParametrosDesempenoQuery() {
  return useQuery({ queryKey: desempenoKeys.parametros, queryFn: fetchParametros })
}
