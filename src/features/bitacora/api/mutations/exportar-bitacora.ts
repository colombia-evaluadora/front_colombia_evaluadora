import { env } from "@/config/env"
import { api } from "@/lib/api-client"
import { AUDIT_API_PREFIX } from "@/lib/api-routes"
import { downloadReport, type ReportKey } from "@/lib/report-client"
import type { ExportFormat, ExportResult } from "@/features/establishment/institution/api/types/export"

import { BITACORA_MODULOS, moduloConSedeJornada } from "@/features/bitacora/api/types/bitacora"
import { toResumenFilters } from "@/features/bitacora/api/query/use-bitacora-resumen-query"
import { toDocumentosFilters, type DocumentosParams } from "@/features/bitacora/api/query/use-documentos-emitidos-query"
import type { BitacoraFilters } from "@/features/bitacora/hooks/use-bitacora-filters"

import {
  toBitacoraFilters,
  toBitacoraSorting,
  type BitacoraParams,
} from "@/features/bitacora/api/query/use-bitacora-query"

/** Columnas del reporte (`reporting.reports.bitacora`), en el orden de la tabla. */
const COLUMNAS = [
  "fecha_texto",
  "usuario_nombre",
  "usuario_rol",
  "sede",
  "jornada",
  "entidad",
  "registro",
  "accion_nombre",
  "descripcion",
  "cambio",
]

const SIN_BACK: ExportResult = { status: "error", message: "La exportación solo está disponible con el back real." }

/** Membrete del PDF (B.1.EXP.1): establecimiento y quién lo generó. */
export interface MembreteBitacora {
  establecimiento?: string
  autor?: string
}

/** Textos del membrete; en Administración del Sistema va el logo de la plataforma y no el establecimiento. */
export function encabezadoBitacora(modulo: BitacoraFilters["modulo"], { establecimiento, autor }: MembreteBitacora) {
  const plataforma = modulo === "ADMINISTRACION"
  return {
    ...(!plataforma && establecimiento && { titulo: establecimiento }),
    subtitulo: `Bitácora · ${BITACORA_MODULOS[modulo]}`,
    ...(autor && { autor }),
    ...(plataforma && { plataforma: "S" }),
  }
}

/** Descarga la consulta con los mismos filtros (Regla 17). `alcance`: los filtros con nombres, para el membrete. */
export async function exportarBitacora(
  format: ExportFormat,
  { filters, sorting }: Pick<BitacoraParams, "filters" | "sorting">,
  alcance: string,
  membrete: MembreteBitacora = {},
): Promise<ExportResult> {
  return exportar("bitacora", format, filters, {
    filters: toBitacoraFilters(filters),
    sorting: toBitacoraSorting(sorting),
    columns: moduloConSedeJornada(filters.modulo) ? COLUMNAS : COLUMNAS.filter((c) => c !== "sede" && c !== "jornada"),
    // En el PDF el módulo va en el subtítulo; el Excel no tiene subtítulo.
    filtersLabel: format === "pdf" ? alcance : `${BITACORA_MODULOS[filters.modulo]} · ${alcance}`,
    encabezado: encabezadoBitacora(filters.modulo, membrete),
  })
}

export async function exportarResumen(format: ExportFormat, filters: BitacoraFilters, alcance: string): Promise<ExportResult> {
  return exportar("bitacora-resumen", format, filters, { filters: toResumenFilters(filters), filtersLabel: alcance })
}

export async function exportarDocumentos(
  format: ExportFormat,
  params: Pick<DocumentosParams, "filters" | "establecimiento">,
  alcance: string,
): Promise<ExportResult> {
  return exportar("bitacora-documentos", format, { modulo: "ADMINISTRACION" }, {
    filters: toDocumentosFilters(params),
    filtersLabel: alcance,
  })
}

async function exportar(
  clave: ReportKey,
  format: ExportFormat,
  { modulo }: Pick<BitacoraFilters, "modulo">,
  reporte: Omit<Parameters<typeof downloadReport>[1], "format">,
): Promise<ExportResult> {
  if (env.ENABLE_API_MOCKING) return SIN_BACK
  const resultado = await downloadReport(clave, { format, ...reporte })
  if (resultado.status === "ok") {
    // Queda constancia de la exportación; el registro no debe tumbar una descarga que ya se hizo.
    await api
      .post(`${AUDIT_API_PREFIX}/bitacora/exportaciones`, {
        MODULO: modulo,
        FORMATO: format === "pdf" ? "PDF" : "EXCEL",
        FILTROS: JSON.stringify(reporte.filters),
        FILAS: String(resultado.filas ?? 0),
      })
      .catch(() => undefined)
  }
  return resultado
}
