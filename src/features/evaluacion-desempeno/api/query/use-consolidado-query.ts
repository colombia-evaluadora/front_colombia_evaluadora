import { useQuery } from "@tanstack/react-query"

import { exportarCsv } from "@/lib/csv"
import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import { toPaginated } from "@/lib/pagination"
import { downloadReport } from "@/lib/report-client"
import type { ExportResult } from "@/features/establishment/institution/api/types/export"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import {
  toAvanceConsolidado,
  toFilaExportacion,
  toOpcionesExportacion,
  toResultadoConsolidado,
  type AvanceConsolidadoRow,
  type FilaExportacionRow,
  type OpcionesExportacionRow,
  type ResultadoConsolidadoRow,
} from "@/features/evaluacion-desempeno/api/rows"
import type {
  ConsolidadoParams,
  ExportacionParams,
  FilaExportacion,
  FormatoExportacion,
  ResultadosConsolidadoParams,
} from "@/features/evaluacion-desempeno/api/types"
import { textoExportado } from "@/lib/texto-exportado"

// --- Consolidado (D.4; contrato §6) ------------------------------------------------------------------------------

/** Filtros del avance (exportado: los reusa Exportar). */
export const toAvanceBody = (p: ConsolidadoParams) => ({
  CICLO: p.ciclo,
  BUSCAR: p.buscar.trim(),
  PAGE_INDEX: p.page,
  PAGE_SIZE: p.pageSize,
})

/** Filtros de los resultados agregados (exportado: los reusa Exportar). */
export const toResultadosBody = (p: ResultadosConsolidadoParams) => ({ ...toAvanceBody(p), AGRUPAR_POR: p.agrupar })

export const fetchAvanceConsolidado = (p: ConsolidadoParams) =>
  evalCol
    .postRows<AvanceConsolidadoRow>(`${BASE_DESEMPENO}/consolidado/avance`, toAvanceBody(p))
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toAvanceConsolidado }))

export const fetchResultadosConsolidado = (p: ResultadosConsolidadoParams) =>
  evalCol
    .postRows<ResultadoConsolidadoRow>(`${BASE_DESEMPENO}/consolidado/resultados`, toResultadosBody(p))
    .then((rows) => toPaginated(rows, { pageSize: p.pageSize, map: toResultadoConsolidado }))

/**
 * `POST /consolidado/avance` (D.4.CON.1): cantidades por estado de cada ciclo de los establecimientos del alcance
 * (el propio para el Administrador del establecimiento; los de su alcance para los territoriales). Sin nombres.
 */
export function useAvanceConsolidadoQuery(params: ConsolidadoParams, enabled = true) {
  return useQuery({
    queryKey: desempenoKeys.consolidado.avance(params),
    queryFn: () => fetchAvanceConsolidado(params),
    placeholderData: (prev) => prev,
    enabled,
  })
}

/**
 * `POST /consolidado/resultados` (D.4.CON.2): distribución por nivel de las evaluaciones En firme, agrupada. El back
 * reserva las celdas (`lib/consolidado.ts`): llegan en null con su motivo y el front escribe «Reservado».
 */
export function useResultadosConsolidadoQuery(params: ResultadosConsolidadoParams, enabled = true) {
  return useQuery({
    queryKey: desempenoKeys.consolidado.resultados(params),
    queryFn: () => fetchResultadosConsolidado(params),
    placeholderData: (prev) => prev,
    enabled,
  })
}

// --- Exportación estructurada (D.8.EXP.1 y 2, Etapa 3) -----------------------------------------------------------

const toExportacionBody = (p: ExportacionParams) => ({ CICLO: p.ciclo, ESTABLECIMIENTOS: p.establecimientos, AGRUPAR_POR: p.agrupar })

export const fetchExportacion = (p: ExportacionParams) =>
  evalCol.postRows<FilaExportacionRow>(`${BASE_DESEMPENO}/consolidado/exportacion`, toExportacionBody(p)).then((rows) => rows.map(toFilaExportacion))

/** `GET /consolidado/exportacion/opciones`: ciclos con evaluaciones En firme, establecimientos del alcance y el grupo mínimo. */
export function useOpcionesExportacionQuery(enabled = true) {
  return useQuery({
    queryKey: desempenoKeys.consolidado.exportacionOpciones,
    queryFn: () => evalCol.getRow<OpcionesExportacionRow>(`${BASE_DESEMPENO}/consolidado/exportacion/opciones`).then(toOpcionesExportacion),
    enabled,
  })
}

/** `POST /consolidado/exportacion`: las filas de la vista previa, las mismas del archivo. */
export function useExportacionQuery(params: ExportacionParams | null) {
  return useQuery({
    queryKey: desempenoKeys.consolidado.exportacion(params ?? { ciclo: 0, establecimientos: [], agrupar: "ESTABLECIMIENTO" }),
    queryFn: () => fetchExportacion(params!),
    enabled: params != null,
  })
}

/** Columnas del archivo; «Agrupación» solo cuando no se agrupa por establecimiento. */
export function columnasExportacion(agrupar: ExportacionParams["agrupar"], etiquetaGrupo: string) {
  return [
    { id: "ciclo", label: "Ciclo" },
    { id: "codigo_dane", label: "Código DANE" },
    { id: "establecimiento", label: "Establecimiento" },
    ...(agrupar === "ESTABLECIMIENTO" ? [] : [{ id: "grupo", label: etiquetaGrupo }]),
    { id: "en_firme", label: "Evaluaciones en firme" },
    { id: "sobresaliente", label: "Sobresaliente" },
    { id: "satisfactorio", label: "Satisfactorio" },
    { id: "no_satisfactorio", label: "No satisfactorio" },
  ]
}

const reservado = (v: number | null) => v ?? "Reservado"

const VALOR_CSV: Record<string, (f: FilaExportacion) => string | number | null> = {
  ciclo: (f) => f.ciclo,
  codigo_dane: (f) => f.codigoDane,
  establecimiento: (f) => f.establecimiento,
  grupo: (f) => f.grupo,
  en_firme: (f) => f.enFirme,
  sobresaliente: (f) => reservado(f.sobresaliente),
  satisfactorio: (f) => reservado(f.satisfactorio),
  no_satisfactorio: (f) => reservado(f.noSatisfactorio),
}

/**
 * Exportar: Excel por el servicio de reportes (`ed-exportacion`); CSV, armado aquí con las mismas filas de la vista
 * previa (el servicio de reportes no genera CSV). Las celdas reservadas salen como «Reservado».
 */
export async function exportarEstructurada(p: ExportacionParams, formato: FormatoExportacion, etiquetaGrupo: string): Promise<ExportResult> {
  const columnas = columnasExportacion(p.agrupar, etiquetaGrupo)
  if (formato === "XLSX") {
    return downloadReport("ed-exportacion", {
      format: "excel",
      filters: toExportacionBody(p),
      columns: columnas.map((c) => c.id),
      columnLabels: Object.fromEntries(columnas.map((c) => [c.id, c.label])),
    })
  }
  const filas = await fetchExportacion(p)
  exportarCsv(`exportacion-evaluacion-desempeno-${p.ciclo}.csv`, columnas.map((c) => c.label), filas.map((f) => columnas.map((c) => VALOR_CSV[c.id](f))))
  return { status: "ok", message: textoExportado(filas.length, "CSV"), filas: filas.length }
}
