import { useMutation } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { AUDIT_API_PREFIX } from "@/lib/api-routes"
import { evalCol } from "@/lib/eval-col-client"
import { downloadReport, MENSAJE_REPORTE_DEMASIADOS, type ReportKey } from "@/lib/report-client"
import type { MutationConfig } from "@/lib/react-query"
import type { ExportFormat, ExportResult } from "@/features/academic-management/reports/api/types/export"


/** Los elegidos que no salen en el documento por no tener resultado definido (Regla 83). */
async function sinResultado(
  tipo: "BOLETIN" | "NARRATIVO_PERIODO" | "NARRATIVO_FINAL" | "INFORME_FINAL",
  input: { grupoId: number; matriculaIds: number[]; periodoId?: number },
): Promise<string[]> {
  try {
    const rows = await evalCol.postRows<{ estudiante: string }>("/informes/sin-resultado", {
      FK_TGRUPO: input.grupoId,
      FK_TPERIODO_EVALUACION: input.periodoId ?? null,
      TIPO: tipo,
      FK_TMATRICULAS: input.matriculaIds,
    })
    return rows.map((r) => r.estudiante)
  } catch {
    // El documento ya se descargó: no saber los nombres no lo convierte en un error.
    return []
  }
}

const avisoPendientes = (nombres: string[], periodo?: string) =>
  `Sin resultado definido${periodo ? ` en ${periodo}` : ""} (no salen en el documento): ${nombres.join(", ")}.`

interface ExportBoletinInput {
  grupoId: number
  /** Un boletín es de un único período. */
  periodoId: number
  /** Uno o varios: van todos en el mismo PDF. */
  matriculaIds: number[]
}

async function exportBoletin(input: ExportBoletinInput): Promise<ExportResult> {
  const result = await downloadReport("boletin", {
    format: "pdf",
    params: { nivel: "primaria" },
    filters: {
      FK_TGRUPO: input.grupoId,
      FK_TPERIODO_EVALUACION: input.periodoId,
      FK_TMATRICULAS: input.matriculaIds,
    },
    // El back omite a quien no tiene el período consolidado (Regla 81); si no
    // queda nadie, el PDF sale en blanco y no se descarga.
    omitirVacio: true,
  })
  if (result.status === "error") return result
  if (result.filas === 0) {
    return {
      status: "error",
      message: "No se generó el boletín: lo seleccionado no tiene notas consolidadas en el período.",
    }
  }
  const pendientes = input.matriculaIds.length > 1 ? await sinResultado("BOLETIN", input) : []
  const n = input.matriculaIds.length - pendientes.length
  const generado = n === 1 ? "Boletín generado." : `${n} boletines generados en un solo documento.`
  return {
    status: "ok",
    message: pendientes.length > 0 ? `${generado} ${avisoPendientes(pendientes)}` : generado,
  }
}

export function useExportBoletin({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof exportBoletin> } = {}) {
  return useMutation({ mutationFn: exportBoletin, ...mutationConfig })
}

export type DocumentoInforme = "narrativo-periodo" | "narrativo-final" | "final"

const CLAVE_DOCUMENTO: Record<DocumentoInforme, ReportKey> = {
  "narrativo-periodo": "informes-narrativo-periodo",
  "narrativo-final": "informes-narrativo-final",
  final: "informes-final-documento",
}

export interface ExportDocumentoInput {
  documento: DocumentoInforme
  grupoId: number
  matriculaIds: number[]
  /** Solo los documentos de período; el final cubre el año. */
  periodoId?: number
  periodoNombre?: string
}

export interface DocumentoResultado extends ExportResult {
  /** Regla 83: el período o el año aún no tiene resultado definido; `message` es el texto para el diálogo. */
  noSePuede?: boolean
}

async function exportDocumento(input: ExportDocumentoInput): Promise<DocumentoResultado> {
  const result = await downloadReport(CLAVE_DOCUMENTO[input.documento], {
    format: "pdf",
    filters: {
      FK_TGRUPO: input.grupoId,
      FK_TMATRICULAS: input.matriculaIds,
      ...(input.periodoId != null && { FK_TPERIODO_EVALUACION: input.periodoId }),
    },
    omitirVacio: true,
  })
  if (result.status === "ok" && result.filas === 0) {
    return { status: "error", message: "No se generó el informe: lo seleccionado no tiene resultado definido." }
  }
  // query-service traduce el 22023 a 400; el 422 es el tope de filas del reporte.
  const reglaSinResultado = result.status === "error" && /^No se puede generar/.test(result.message)
  if (result.status === "error" && (reglaSinResultado || result.codigo === 422)) {
    const delBack = result.message !== MENSAJE_REPORTE_DEMASIADOS
    const de = input.periodoNombre ? `de ${input.periodoNombre}` : "final"
    return {
      ...result,
      noSePuede: true,
      message: delBack
        ? result.message
        : `No se puede generar el informe ${de} porque aún no tiene resultado definido. Puede consultarlo en pantalla.`,
    }
  }
  if (result.status === "ok") {
    const tipo =
      input.documento === "final"
        ? "INFORME_FINAL"
        : input.documento === "narrativo-final"
          ? "NARRATIVO_FINAL"
          : "NARRATIVO_PERIODO"
    const pendientes = input.matriculaIds.length > 1 ? await sinResultado(tipo, input) : []
    const n = input.matriculaIds.length - pendientes.length
    const generado = n === 1 ? "Informe generado." : `${n} informes generados en un solo documento.`
    return {
      ...result,
      message: pendientes.length > 0 ? `${generado} ${avisoPendientes(pendientes, input.periodoNombre)}` : generado,
    }
  }
  return result
}

export function useExportDocumentoInforme({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof exportDocumento> } = {}) {
  return useMutation({ mutationFn: exportDocumento, ...mutationConfig })
}

interface ExportTablaInput {
  format: ExportFormat
  grupoId: number
  periodos?: number[]
  /** El mismo texto del buscador de la tabla: lo que se ve es lo que baja. */
  search?: string
  /** El resumen con nombres para el membrete; sin esto se imprimen los ids. */
  filtersLabel?: string
}

async function exportTabla(input: ExportTablaInput): Promise<ExportResult> {
  const filters = {
    FK_TGRUPO: input.grupoId,
    PERIODOS: input.periodos?.length ? input.periodos : null,
    SEARCH: input.search?.trim() || null,
  }
  const resultado = await downloadReport("informes-tabla", {
    format: input.format,
    filters,
    filtersLabel: input.filtersLabel,
  })
  if (resultado.status === "ok") {
    // Toda exportación queda en la Bitácora (Regla 83); el registro no tumba una descarga ya hecha.
    await api
      .post(`${AUDIT_API_PREFIX}/bitacora/exportaciones`, {
        MODULO: "GESTION_ACADEMICA",
        FORMATO: input.format === "pdf" ? "PDF" : "EXCEL",
        FILTROS: JSON.stringify({ reporte: "informes-tabla", ...filters }),
        // Las filas del reporte son celdas, no estudiantes.
        FILAS: String(resultado.filas ?? 0),
      })
      .catch(() => undefined)
  }
  return resultado
}

export function useExportTabla({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof exportTabla> } = {}) {
  return useMutation({ mutationFn: exportTabla, ...mutationConfig })
}

interface ExportPendientesInput {
  vista: "estudiantes" | "responsables"
  grupos: number[]
  periodoId: number
}

function exportPendientes({ vista, grupos, periodoId }: ExportPendientesInput): Promise<ExportResult> {
  return downloadReport(`informes-pendientes-${vista}`, {
    format: "excel",
    filters: { GRUPOS: grupos, PERIODOS: [periodoId] },
  })
}

export function useExportPendientes({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof exportPendientes> } = {}) {
  return useMutation({ mutationFn: exportPendientes, ...mutationConfig })
}

export type AccionLibroCalificaciones = "IMPRIMIR" | "EXPORTAR_PDF" | "EXPORTAR_EXCEL"

interface ExportLibroInput {
  accion: AccionLibroCalificaciones
  grupoId: number
  asignaturaId: number
  periodoId: number
  /** El mismo texto del buscador del Libro: lo que se ve es lo que baja. */
  search?: string
}

const MENSAJE_LIBRO: Record<AccionLibroCalificaciones, string> = {
  IMPRIMIR: "Libro de calificaciones generado para imprimir.",
  EXPORTAR_PDF: "Libro de calificaciones exportado a PDF.",
  EXPORTAR_EXCEL: "Libro de calificaciones exportado a Excel.",
}

async function exportLibroCalificaciones(input: ExportLibroInput): Promise<ExportResult> {
  const resultado = await downloadReport("informes-libro-calificaciones", {
    format: input.accion === "EXPORTAR_EXCEL" ? "excel" : "pdf",
    filters: {
      FK_TGRUPO: input.grupoId,
      FK_TASIGNATURA: input.asignaturaId,
      FK_TPERIODO_EVALUACION: input.periodoId,
      SEARCH: input.search?.trim() || null,
      ACCION: input.accion,
    },
  })
  // El documento llega en formato largo (una fila por celda): el conteo de
  // registros de downloadReport no son estudiantes y confunde.
  return resultado.status === "ok" && resultado.filas !== 0
    ? { ...resultado, message: MENSAJE_LIBRO[input.accion] }
    : resultado
}

export function useExportLibroCalificaciones({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof exportLibroCalificaciones> } = {}) {
  return useMutation({ mutationFn: exportLibroCalificaciones, ...mutationConfig })
}

interface ExportConsolidadoInput {
  grupoId: number
  /** `null` = informe final del año. */
  periodoId: number | null
}

async function exportConsolidadoGrupo(input: ExportConsolidadoInput): Promise<ExportResult> {
  const resultado = await downloadReport("informes-consolidado-documento", {
    format: "pdf",
    filters: { FK_TGRUPO: input.grupoId, FK_TPERIODO_EVALUACION: input.periodoId },
  })
  // Formato largo (estudiante x asignatura): el conteo de filas no son estudiantes.
  return resultado.status === "ok" && resultado.filas !== 0
    ? { ...resultado, message: "Consolidado del grupo descargado en PDF." }
    : resultado
}

export function useExportConsolidadoGrupo({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof exportConsolidadoGrupo> } = {}) {
  return useMutation({ mutationFn: exportConsolidadoGrupo, ...mutationConfig })
}
