import type { ExportFormat } from "@/features/establishment/institution/api/types/export"
import { downloadReport } from "@/lib/report-client"

import type { ParametrosEstudiantesDesglose } from "@/features/inicio/api/query/use-estudiantes-desglose-query"
import type { ColumnaTabla, OpcionesDesglose, ParametrosDesglose } from "@/features/inicio/api/types/inicio"

/** Columnas fijas del reporte `inicio-desglose` en el reporting-service (C01..C12). */
export const MAX_COLUMNAS_DESGLOSE = 12

const claveColumna = (i: number) => `c${String(i + 1).padStart(2, "0")}`

/** Membrete con nombres, no ids: los filtros elegidos y la agrupación. */
export function membreteDesglose(opciones: OpcionesDesglose, params: ParametrosDesglose, nombreAgrupacion: (v: string) => string) {
  const partes = opciones.filtros.flatMap((f) => {
    const ids = new Set(params.filtros[f.id] ?? [])
    const nombres = f.opciones.filter((o) => ids.has(o.id)).map((o) => o.nombre)
    return nombres.length > 0 ? [`${f.rotulo}: ${nombres.join(", ")}`] : []
  })
  const ciclo = opciones.ciclos?.find((c) => c.id === params.ciclo)?.nombre ?? opciones.ciclo
  if (ciclo) partes.unshift(`Ciclo: ${ciclo}`)
  if (params.agruparPor) partes.push(`Agrupar por: ${nombreAgrupacion(params.agruparPor)}`)
  if (params.mostrar === "EXCLUIDOS") partes.push("Mostrar: Excluidos")
  if (params.texto) partes.push(`Buscar: ${params.texto}`)
  return partes.join(" · ")
}

/** Cuerpo de `POST /reportes/inicio-desglose`: los filtros del desglose y sus columnas con los rótulos de la pantalla. */
export function cuerpoExportarDesglose(codigo: string, params: ParametrosDesglose, columnas: ColumnaTabla[]) {
  const usadas = columnas.slice(0, MAX_COLUMNAS_DESGLOSE)
  return {
    filters: {
      CODIGO: codigo,
      FILTROS: params.filtros,
      AGRUPAR_POR: params.agruparPor,
      MOSTRAR: params.mostrar,
      ...(params.texto != null ? { TEXTO: params.texto } : {}),
      ...(params.ciclo != null ? { CICLO: params.ciclo } : {}),
    },
    columns: usadas.map((_, i) => claveColumna(i)),
    columnLabels: Object.fromEntries(usadas.map((c, i) => [claveColumna(i), c.rotulo])),
  }
}

export const exportarDesglose = (
  format: ExportFormat,
  codigo: string,
  params: ParametrosDesglose,
  columnas: ColumnaTabla[],
  filtersLabel?: string,
) => downloadReport("inicio-desglose", { format, ...cuerpoExportarDesglose(codigo, params, columnas), filtersLabel: filtersLabel || undefined })

/** `POST /reportes/inicio-desglose-estudiantes`: la lista de la celda (sin paginar) con el texto buscado. */
export const exportarEstudiantesDesglose = (
  format: ExportFormat,
  codigo: string,
  { clave, agruparPor, filtros, texto, sede, grado }: ParametrosEstudiantesDesglose,
  columnas: ColumnaTabla[],
  filtersLabel?: string,
) => {
  const usadas = columnas.slice(0, MAX_COLUMNAS_DESGLOSE)
  return downloadReport("inicio-desglose-estudiantes", {
    format,
    filters: { CODIGO: codigo, CLAVE: clave, AGRUPAR_POR: agruparPor ?? null, FILTROS: filtros ?? {}, TEXTO: texto ?? "", SEDE: sede ?? null, GRADO: grado ?? null },
    columns: usadas.map((_, i) => claveColumna(i)),
    columnLabels: Object.fromEntries(usadas.map((c, i) => [claveColumna(i), c.rotulo])),
    filtersLabel: filtersLabel || undefined,
  })
}
