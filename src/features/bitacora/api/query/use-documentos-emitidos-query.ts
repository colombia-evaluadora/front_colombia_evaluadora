import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { endOfDay, startOfDay } from "date-fns"

import { env } from "@/config/env"
import { api } from "@/lib/api-client"
import { formatDateValue, parseDateValue } from "@/lib/date-value"
import { toPageCount } from "@/lib/pagination"
import { unwrapRows, type RowsEnvelope } from "@/lib/response-envelope"

import { DOCUMENTOS_MOCK } from "@/features/bitacora/api/mock-documentos"
import { bitacoraKeys } from "@/features/bitacora/api/query-keys"
import type {
  DocumentoEmitido,
  DocumentosFiltros,
  DocumentosPagina,
} from "@/features/bitacora/api/types/documentos"

export interface DocumentosParams {
  filters: DocumentosFiltros
  /** Solo lo elige el Superadministrador; a los demás el back los fija en el suyo. */
  establecimiento: string
  pageIndex: number
  pageSize: number
}

/** Fila de `POST /eval-col/bitacora/documentos/query`. */
interface DocumentoRow extends DocumentoEmitido {
  total_count: number | string
}

export function toDocumentosFilters({ filters: f, establecimiento }: Pick<DocumentosParams, "filters" | "establecimiento">) {
  return {
    FK_ESTABLECIMIENTO: establecimiento ? Number(establecimiento) : undefined,
    FK_SEDE: f.sede ? Number(f.sede) : undefined,
    FK_JORNADA: f.jornada ? Number(f.jornada) : undefined,
    BUSQUEDA: f.q.trim().length >= 3 ? f.q.trim() : undefined,
    TIPO: f.tipo || undefined,
    ESTADO: f.estado || undefined,
    DESDE: f.desde,
    HASTA: f.hasta,
  }
}

async function fetchDocumentos(params: DocumentosParams): Promise<DocumentosPagina> {
  if (env.ENABLE_API_MOCKING) return documentosMock(params)
  const response = await api.query<RowsEnvelope<DocumentoRow>>("/eval-col/bitacora/documentos/query", {
    filters: toDocumentosFilters(params),
    pageIndex: params.pageIndex,
    pageSize: params.pageSize,
  })
  const rows = unwrapRows(response)
  const totalCount = Number(rows[0]?.total_count ?? 0)
  return { rows, totalCount, pageCount: toPageCount(totalCount, params.pageSize) }
}

/** B.8.LIS.1: documentos emitidos con código QR, su estado y cuántas veces se verificaron. */
export function useDocumentosEmitidosQuery(params: DocumentosParams, enabled = true) {
  return useQuery({
    queryKey: bitacoraKeys.documentos(params),
    queryFn: () => fetchDocumentos(params),
    placeholderData: keepPreviousData,
    enabled,
  })
}

// --- Mock -----------------------------------------------------------------

const normalizar = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

const DIA_MS = 86_400_000

/** Junta los ejemplos (cinco meses) en los últimos 30 días, el rango por defecto, sin cambiar su orden. */
function documentosRecientes(): DocumentoEmitido[] {
  const ultimo = Math.max(...DOCUMENTOS_MOCK.map((d) => startOfDay(new Date(d.generadoEn)).getTime()))
  const mover = (iso: string) => {
    const dia = startOfDay(new Date(`${iso.slice(0, 10)}T00:00:00`))
    const atras = Math.round((ultimo - dia.getTime()) / DIA_MS / 6)
    return formatDateValue(new Date(startOfDay(new Date()).getTime() - atras * DIA_MS)) + iso.slice(10)
  }
  return DOCUMENTOS_MOCK.map((d) => ({
    ...d,
    generadoEn: mover(d.generadoEn),
    historial: d.historial.map((h) => ({ ...h, fecha: h.fecha && mover(h.fecha) })),
    consultasDetalle: d.consultasDetalle.map((c) => ({ ...c, fecha: mover(c.fecha) })),
  }))
}

async function documentosMock({ filters: f, pageIndex, pageSize }: DocumentosParams): Promise<DocumentosPagina> {
  await new Promise((r) => setTimeout(r, 250))
  const q = f.q.trim().length >= 3 ? normalizar(f.q.trim()) : ""
  const desde = parseDateValue(f.desde)
  const hasta = parseDateValue(f.hasta)
  const filtrados = documentosRecientes().filter((d) => {
    const generado = new Date(d.generadoEn)
    return (
      (!q || normalizar(`${d.codigo} ${d.estudiante} ${d.documentoEstudiante}`).includes(q)) &&
      (!f.tipo || d.tipo === f.tipo) &&
      (!f.estado || d.estado === f.estado) &&
      (!desde || generado >= startOfDay(desde)) &&
      (!hasta || generado <= endOfDay(hasta))
    )
  }).sort((a, b) => b.generadoEn.localeCompare(a.generadoEn))
  return {
    rows: filtrados.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize),
    totalCount: filtrados.length,
    pageCount: toPageCount(filtrados.length, pageSize),
  }
}
