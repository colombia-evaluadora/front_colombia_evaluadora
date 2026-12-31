import type { DocumentoRef, DocumentosParams, EncabezadoRef, FuncionariosOpcionesParams, VistaPreviaRef } from "@/features/configuracion-reportes/api/types"
import type {
  AvisosParams,
  ContenidoAviso,
  FuenteDocumentoCreado,
  ModelosParams,
  PlantillasParams,
} from "@/features/configuracion-reportes/api/types-plantillas"

import type { ReportesParams } from "@/features/configuracion-reportes/api/types-reportes-externos"

const all = ["configuracion-reportes"] as const
const reportesExternos = [...all, "reportes-externos"] as const
const parametrosCalidad = [...all, "parametros-calidad"] as const
const documentos = [...all, "documentos"] as const
const plantillas = [...all, "plantillas-base"] as const
const avisos = [...all, "avisos-correo"] as const
const modelosGraficos = [...all, "modelos-graficos"] as const
const establecimientoDe = (ref: DocumentoRef) => ref.establecimiento ?? "none"

/** Única fuente de las keys del módulo: cada nivel extiende al anterior. */
export const configuracionReportesKeys = {
  all,
  documentos: {
    all: documentos,
    listas: [...documentos, "lista"] as const,
    lista: (params: DocumentosParams) => [...documentos, "lista", params] as const,
    detalle: (ref: DocumentoRef) => [...documentos, "detalle", ref.id, establecimientoDe(ref)] as const,
    funcionarios: (params: FuncionariosOpcionesParams) =>
      [...documentos, "funcionarios", params.id, establecimientoDe(params), params.cargo, params.buscar] as const,
    modelos: (ref: DocumentoRef) => [...documentos, "modelos", ref.id, establecimientoDe(ref)] as const,
    vistaPrevia: (ref: VistaPreviaRef) =>
      [...documentos, "vista-previa", ref.id, ref.base ? "base" : establecimientoDe(ref), ref.texto ?? "", ref.borrador ?? {}] as const,
  },
  encabezado: (ref: EncabezadoRef) => [...all, "encabezado", ref.establecimiento ?? "none"] as const,
  establecimientos: [...all, "establecimientos"] as const,
  plantillas: {
    all: plantillas,
    lista: (params: PlantillasParams) => [...plantillas, "lista", params] as const,
    detalle: (id: number) => [...plantillas, "detalle", id] as const,
    opciones: [...plantillas, "opciones"] as const,
  },
  avisos: {
    all: avisos,
    lista: (params: AvisosParams) => [...avisos, "lista", params] as const,
    detalle: (id: number) => [...avisos, "detalle", id] as const,
    vistaPrevia: (id: number, contenido: ContenidoAviso | null) => [...avisos, "vista-previa", id, contenido] as const,
  },
  modelosGraficos: {
    all: modelosGraficos,
    lista: (params: ModelosParams) => [...modelosGraficos, "lista", params] as const,
  },
  documentosCreados: (fuente: FuenteDocumentoCreado) => [...all, "documentos-creados", fuente] as const,
  reportesExternos: {
    all: reportesExternos,
    lista: (params: ReportesParams) => [...reportesExternos, "lista", params] as const,
    detalle: (id: number) => [...reportesExternos, "detalle", id] as const,
    datos: (unidad: number) => [...reportesExternos, "datos", unidad] as const,
    equivalencias: (id: number, columna: number) => [...reportesExternos, "equivalencias", id, columna] as const,
  },
  parametrosCalidad: {
    all: parametrosCalidad,
    lista: [...parametrosCalidad, "lista"] as const,
    detalle: (id: number) => [...parametrosCalidad, "detalle", id] as const,
  },
}
