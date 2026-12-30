import { evalCol } from "@/lib/eval-col-client"
import { downloadReport } from "@/lib/report-client"
import type { ExportResult } from "@/features/establishment/institution/api/types/export"

import { desenvolver } from "@/features/gestion-estudiantil/commons/api/jsonb"
import type { SiuceFiltros } from "@/features/gestion-estudiantil/convivencia/api/comite-types"

/** Acta de una sesión del Comité en PDF (clave `convivencia-acta-comite`). */
export function descargarActa(fkSesion: number, nombreArchivo?: string): Promise<ExportResult> {
  return downloadReport("convivencia-acta-comite", { format: "pdf", filters: { FK_SESION: fkSesion }, nombreArchivo })
}

/** Reporte de apoyo para el SIUCE en Excel (clave `convivencia-siuce`); `columnas` = claves de `SIUCE_COLUMNAS`. */
export function descargarSiuce(filtros: SiuceFiltros, columnas: string[]): Promise<ExportResult> {
  return downloadReport("convivencia-siuce", {
    format: "excel",
    columns: columnas,
    filters: { ...filtros, COLUMNAS: columnas },
    omitirVacio: true,
  })
}

/**
 * Casos que el rango por Fecha de los hechos deja fuera por tenerla desconocida (§3.4). `null` si no se pudo consultar:
 * es un dato del aviso y no debe tumbar la exportación.
 */
export async function contarSinFechaSiuce(filtros: SiuceFiltros): Promise<number | null> {
  try {
    const row = await evalCol.postRow<Record<string, unknown>>("/gestion-estudiantil/convivencia/siuce/vista-previa", filtros, {
      readOnly: true,
    })
    const previa = desenvolver<{ excluidos_fecha_desconocida?: number }>(row, "vista_previa", "Sin vista previa")
    return previa.excluidos_fecha_desconocida ?? 0
  } catch {
    return null
  }
}

/** Documentos PDF de un proceso disciplinario (G.2.PRD.DOC.1-3). */
export type DocumentoProceso = "comunicacion_cargos" | "acta_descargos" | "resolucion"

const CLAVE_DOCUMENTO_PROCESO = {
  comunicacion_cargos: "convivencia-proceso-comunicacion-cargos",
  acta_descargos: "convivencia-proceso-acta-descargos",
  resolucion: "convivencia-proceso-resolucion",
} as const

/** `borrador`: lo escrito sin registrar; viaja serializado porque query-service aplana los objetos del cuerpo. */
export function descargarDocumentoProceso(
  documento: DocumentoProceso,
  fkProceso: number,
  fkRecurso?: number | null,
  borrador?: Record<string, unknown>,
): Promise<ExportResult> {
  return downloadReport(CLAVE_DOCUMENTO_PROCESO[documento], {
    format: "pdf",
    filters: {
      FK_PROCESO: fkProceso,
      ...(fkRecurso != null && { FK_RECURSO: fkRecurso }),
      ...(borrador && { BORRADOR: JSON.stringify(borrador) }),
    },
  })
}
