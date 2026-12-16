import type { DocumentoRef, DocumentosParams, EncabezadoRef, FuncionariosOpcionesParams, VistaPreviaRef } from "@/features/configuracion-reportes/api/types"

const all = ["configuracion-reportes"] as const
const documentos = [...all, "documentos"] as const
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
    vistaPrevia: (ref: VistaPreviaRef) => [...documentos, "vista-previa", ref.id, establecimientoDe(ref), ref.texto ?? ""] as const,
  },
  encabezado: (ref: EncabezadoRef) => [...all, "encabezado", ref.establecimiento ?? "none"] as const,
  establecimientos: [...all, "establecimientos"] as const,
}
