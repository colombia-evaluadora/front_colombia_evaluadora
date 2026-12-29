import { useMutation } from "@tanstack/react-query"

import { downloadReport } from "@/lib/report-client"
import type { ExportResult } from "@/features/establishment/institution/api/types/export"

/** Los cuatro tipos de la Regla 96; Calificaciones y Rúbricas solo en grados Evaluativos. */
export type TipoPlanillaAuxiliar = "LISTADO" | "ASISTENCIA" | "CALIFICACIONES" | "RUBRICAS"

export interface PlanillaAuxiliarInput {
  tipo: TipoPlanillaAuxiliar
  grupo: number
  /** null = Todas (una hoja por [Área]). No aplica a Listado. */
  asignatura: number | null
  periodo: number | null
  contenido: "EN_BLANCO" | "CON_REGISTRADO"
  columnas: number
  /** Resumen legible para la Bitácora (grupo, área, período). */
  etiquetas: Record<string, string>
}

/** Filtros de `POST /reportes/planilla-auxiliar` (sso V753, `BODY.FILTERS.*`). */
export function filtrosPlanillaAuxiliar(input: PlanillaAuxiliarInput) {
  if (input.tipo === "LISTADO") return { TIPO: "LISTADO", GRUPO: input.grupo, COLUMNAS: input.columnas }
  return {
    TIPO: input.tipo,
    GRUPO: input.grupo,
    ASIGNATURA: input.asignatura ?? undefined,
    PERIODO: input.periodo,
    // Rúbricas reproduce los criterios: no tiene «en blanco / con lo registrado».
    CONTENIDO: input.tipo === "RUBRICAS" ? undefined : input.contenido,
  }
}

/** Descarga el PDF de la planilla; la generación la registra en la Bitácora el propio servidor. */
export function descargarPlanillaAuxiliar(input: PlanillaAuxiliarInput): Promise<ExportResult> {
  return downloadReport("planilla-auxiliar", {
    format: "pdf",
    filters: filtrosPlanillaAuxiliar(input),
    params: { tipo: input.tipo.toLowerCase() },
  })
}

export function useDescargarPlanillaAuxiliar() {
  return useMutation({ mutationFn: descargarPlanillaAuxiliar })
}
