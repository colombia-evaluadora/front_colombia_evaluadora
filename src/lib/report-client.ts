import Axios from "axios"
import type { AxiosResponse } from "axios"

import { env } from "@/config/env"
import { authRequestInterceptor, cleanErrorMessage } from "@/lib/api-client"
import { avisarSiReporteNoConfigurado } from "@/lib/reporte-no-configurado"
import type { ExportFormat, ExportResult } from "@/features/establishment/institution/api/types/export"

/** Cliente del `reporting-service`: instancia propia porque se necesitan las cabeceras de la respuesta. */
const reportApi = Axios.create({
  baseURL: env.API_URL,
  // Todo llega como binario, también los errores (ver `mensajeDeError`).
  responseType: "blob",
})

reportApi.interceptors.request.use(authRequestInterceptor)

/** Claves de `reporting.reports.*` del `reporting-service`. */
export type ReportKey =
  | "funcionarios"
  | "convivencia-en-el-tiempo"
  | "establecimientos"
  | "vinculos-participacion"
  | "sedes"
  | "periodos-academicos"
  | "periodos-evaluacion"
  | "plan-estudio"
  | "periodo-planes-estudio"
  | "periodo-horarios"
  | "grados"
  | "areas"
  | "escalas"
  | "asignaciones"
  | "asistencia"
  | "asistencia-por-grupo"
  | "planilla-auxiliar"
  | "matricula"
  | "matricula-complementaria-sorteo"
  | "matricula-carne"
  | "matricula-hoja"
  | "matricula-constancia"
  | "matricula-paquete-soporte"
  | "matricula-acta-retiro"
  | "promocion-reprobados"
  | "promocion-areas-pendientes"
  | "actualizacion-datos-solicitudes"
  | "informes-matriculados"
  | "informes-matricula"
  | "informes-nivelaciones"
  | "informes-cupos"
  | "informes-reservas-confirmar"
  | "informes-traslados"
  | "territorial-seguimiento-reservas"
  | "territorial-seguimiento-traslados"
  | "informes-inscripciones"
  | "informes-demanda"
  | "informes-edades"
  | "informes-edades-tabla"
  | "reporte-externo"
  | "hoja-apoyo-c600"
  | "informes-fuera-matricula"
  | "informes-fuera-matricula-establecimientos"
  | "informes-calidad"
  | "informes-certificado-calificaciones"
  | "informes-libro-estudiantes"
  | "informes-libro-grupos"
  | "informes-diplomas"
  | "informes-actas-graduacion"
  | "informes-libro-actas"
  | "informes-certificados-culminacion"
  | "reservas-cupo"
  | "informes-culminacion"
  | "informes-graduacion"
  | "informes-estadistica-tabla"
  | "informes-estadistica-ranking"
  | "informes-estadistica-caja"
  | "informes-estadistica-actividades"
  | "informes-estadistica-dispersion"
  | "informes-estadistica-evolucion"
  | "informes-estadistica-transicion"
  | "planeador-estadistica-actividad"
  | "planeador-estadistica-ranking"
  | "planeador-estadistica-caja"
  | "informes"
  | "informes-tabla"
  | "informes-pendientes-estudiantes"
  | "informes-pendientes-responsables"
  | "informes-libro-calificaciones"
  | "informes-consolidado-documento"
  | "informes-narrativo-periodo"
  | "informes-narrativo-final"
  | "informes-final-documento"
  // Desglose de un indicador del Inicio (H.1.IND.*): la agrupación y los filtros elegidos.
  | "inicio-desglose"
  // Estudiantes de una celda del desglose (H.1.IND.3), con el texto buscado.
  | "inicio-desglose-estudiantes"
  | "boletin"
  | "planeador-actividades"
  | "planeador-unidades"
  | "referentes-curriculares"
  | "auditoria-sesiones"
  | "auditoria-tabla-operaciones"
  | "auditoria-sesion-operaciones"
  | "bitacora"
  | "bitacora-resumen"
  | "bitacora-documentos"
  | "ingresos"
  | "observador"
  | "seguimiento-ensenanza"
  | "orientacion-remision"
  | "remision-externa"
  | "orientacion-ficha"
  | "inclusion-informe"
  | "piar-plan"
  | "piar-acta"
  | "piar-actualizacion"
  | "observador-anotaciones"
  | "convivencia-acta-comite"
  | "convivencia-siuce"
  | "convivencia-proceso-comunicacion-cargos"
  | "convivencia-proceso-acta-descargos"
  | "convivencia-proceso-resolucion"
  | "inscripcion-lista-sorteo"
  | "prevencion-indicadores"
  | "prevencion-indicadores"
  | "prevencion-indicadores-extraedad"
  | "prevencion-simpade"
  | "prevencion-embarazo-siuce"
  | "prevencion-consumo-siuce"
  | "citacion-documento"
  | "compromiso-documento"
  | "servicio-social-certificado"
  | "reconocimiento-mencion-honor"
  | "reintegracion-acta-retiro"
  | "reintegracion-ficha-visita"
  | "reintegracion-remisiones"
  | "actividades-extracurriculares"
  | "servicio-social"
  | "ed-evaluaciones"
  | "ed-protocolo"
  | "ed-edicto"
  | "ed-consolidado"
  | "documento-vista-previa"
  | "documento-creado"
  | "ed-exportacion"

interface ReportInput {
  format: ExportFormat
  /** Los mismos filtros que la tabla; vacío = todo. */
  filters?: unknown
  sorting?: unknown
  /** Columnas a incluir, en orden; solo filtra las ya declaradas del reporte. Vacío = todas. */
  columns?: string[]
  /** Resumen de filtros ya escrito para el membrete (con nombres, no ids). */
  filtersLabel?: string
  /** Encabezados que reemplazan a los configurados, por clave de columna. */
  columnLabels?: Record<string, string>
  /** Query params de la URL (ej. `nivel` del boletín). */
  params?: Record<string, string>
  /**
   * Con 0 filas no se guarda el archivo. Un listado vacío se descarga igual
   * (dice "sin registros"), pero un boletín vacío es un PDF en blanco: la
   * plantilla usa `NoPages` y el servicio responde 200 igual.
   */
  omitirVacio?: boolean
  /** Nombre del fichero guardado; sin él, el del servidor (`content-disposition`). */
  nombreArchivo?: string
  /** Abre el archivo en una pestaña nueva en vez de guardarlo (visor de PDF del navegador). */
  abrir?: boolean
}

const ETIQUETA_FORMATO: Record<ExportFormat, string> = {
  pdf: "PDF",
  excel: "Excel",
}

/** Pide el reporte, dispara la descarga y devuelve `{ status, message }`. */
export async function downloadReport(
  key: ReportKey,
  { format, filters, sorting, columns, filtersLabel, columnLabels, params, omitirVacio, nombreArchivo, abrir }: ReportInput,
): Promise<ExportResult> {
  try {
    // Genérico explícito: la augmentación global de axios en `api-client` lo retipa.
    const response = await reportApi.post<AxiosResponse<Blob>>(`/reportes/${key}`, {
      format,
      filters,
      sorting,
      columns,
      filtersLabel,
      columnLabels,
    }, { params })

    const blob = response.data as Blob
    const filas = Number(response.headers["x-report-rows"])
    const nombre = nombreArchivo ?? nombreDeArchivo(response.headers["content-disposition"]) ?? `${key}.${format === "pdf" ? "pdf" : "xlsx"}`

    const vacio = Number.isFinite(filas) && filas === 0
    if (!(vacio && omitirVacio)) {
      if (abrir) abrirEnPestana(blob)
      else guardar(blob, nombre)
    }

    // Vacío se descarga igual (salvo `omitirVacio`), pero se avisa.
    if (vacio) {
      return { status: "ok", message: "No hay registros que coincidan con los filtros.", filas }
    }

    const cuantos = Number.isFinite(filas) ? `${filas} registro(s)` : "El listado"
    return {
      status: "ok",
      message: `${cuantos} exportado(s) a ${ETIQUETA_FORMATO[format]}.`,
      filas: Number.isFinite(filas) ? filas : undefined,
    }
  } catch (error) {
    const codigo = Axios.isAxiosError(error) ? error.response?.status : undefined
    const message = await mensajeDeError(error)
    if (codigo === 409) avisarSiReporteNoConfigurado(message)
    return { status: "error", message, codigo }
  }
}

/** Pide un reporte en PDF y devuelve el archivo sin guardarlo (vista previa en un modal). */
export async function fetchReportPdf(key: ReportKey, { filters }: { filters?: unknown }): Promise<Blob> {
  try {
    const response = await reportApi.post<AxiosResponse<Blob>>(`/reportes/${key}`, { format: "pdf", filters })
    const blob = response.data as Blob
    return blob.type ? blob : new Blob([blob], { type: "application/pdf" })
  } catch (error) {
    const message = await mensajeDeError(error)
    if (Axios.isAxiosError(error) && error.response?.status === 409) avisarSiReporteNoConfigurado(message)
    throw new Error(message)
  }
}

/** Lo que dice `mensajeDeError` ante un 422 sin cuerpo legible. */
export const MENSAJE_REPORTE_DEMASIADOS = "El reporte tiene demasiados registros. Agrega filtros para acotarlo."

/** `attachment; filename="x.pdf"; filename*=UTF-8''x.pdf` → `x.pdf`. */
function nombreDeArchivo(contentDisposition: unknown): string | null {
  if (typeof contentDisposition !== "string") return null

  // Primero `filename*`, que conserva las tildes.
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition)
  if (utf8?.[1]) {
    try {
      return decodeURIComponent(utf8[1])
    } catch {
      // Mal formado: se usa `filename`.
    }
  }

  const simple = /filename="?([^";]+)"?/i.exec(contentDisposition)
  return simple?.[1] ?? null
}

function abrirEnPestana(blob: Blob) {
  const url = URL.createObjectURL(blob)
  window.open(url, "_blank", "noopener")
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function guardar(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement("a")
  enlace.href = url
  enlace.download = nombre
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()

  // Revocar diferido: hacerlo enseguida cancela la descarga en silencio.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/** Con `responseType: "blob"` el error también es un Blob: se lee su `message`. */
async function mensajeDeError(error: unknown): Promise<string> {
  const respuesta = Axios.isAxiosError(error) ? error.response : undefined
  const cuerpo = respuesta?.data

  if (cuerpo instanceof Blob) {
    try {
      const texto = await cuerpo.text()
      const json = JSON.parse(texto) as { message?: string; detail?: string }
      const mensaje = json.message ?? json.detail
      if (mensaje) return cleanErrorMessage(mensaje)
    } catch {
      // No era JSON.
    }
  }

  if (respuesta?.status === 422) {
    return MENSAJE_REPORTE_DEMASIADOS
  }
  return "No se pudo generar el reporte."
}
