import type { ExportFormat } from "@/features/establishment/institution/api/types/export"
import { downloadReport } from "@/lib/report-client"

import type { ColumnaTabla, OpcionesDesglose, ParametrosDesglose } from "@/features/inicio/api/types/inicio"

/** Columnas fijas del reporte `inicio-desglose` en el reporting-service (C01..C12). */
export const MAX_COLUMNAS_DESGLOSE = 12

const clave = (i: number) => `c${String(i + 1).padStart(2, "0")}`

/** Membrete con nombres, no ids: los filtros elegidos y la agrupación. */
export function membreteDesglose(opciones: OpcionesDesglose, params: ParametrosDesglose, nombreAgrupacion: (v: string) => string) {
  const partes = opciones.filtros.flatMap((f) => {
    const ids = new Set(params.filtros[f.id] ?? [])
    const nombres = f.opciones.filter((o) => ids.has(o.id)).map((o) => o.nombre)
    return nombres.length > 0 ? [`${f.rotulo}: ${nombres.join(", ")}`] : []
  })
  if (params.agruparPor) partes.push(`Agrupar por: ${nombreAgrupacion(params.agruparPor)}`)
  if (params.mostrar === "EXCLUIDOS") partes.push("Mostrar: Excluidos")
  return partes.join(" · ")
}

/** Cuerpo de `POST /reportes/inicio-desglose`: los filtros del desglose y sus columnas con los rótulos de la pantalla. */
export function cuerpoExportarDesglose(codigo: string, params: ParametrosDesglose, columnas: ColumnaTabla[]) {
  const usadas = columnas.slice(0, MAX_COLUMNAS_DESGLOSE)
  return {
    filters: { CODIGO: codigo, FILTROS: params.filtros, AGRUPAR_POR: params.agruparPor, MOSTRAR: params.mostrar },
    columns: usadas.map((_, i) => clave(i)),
    columnLabels: Object.fromEntries(usadas.map((c, i) => [clave(i), c.rotulo])),
  }
}

export const exportarDesglose = (
  format: ExportFormat,
  codigo: string,
  params: ParametrosDesglose,
  columnas: ColumnaTabla[],
  filtersLabel?: string,
) => downloadReport("inicio-desglose", { format, ...cuerpoExportarDesglose(codigo, params, columnas), filtersLabel: filtersLabel || undefined })
