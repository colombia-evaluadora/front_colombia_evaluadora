import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import { toEvidenciaSistema, type EvidenciaSistemaRow } from "@/features/evaluacion-desempeno/api/rows"
import type { ResumenSistemaAdjuntado } from "@/features/evaluacion-desempeno/api/types"

export const fetchEvidenciaSistema = () =>
  evalCol.getRows<EvidenciaSistemaRow>(`${BASE_DESEMPENO}/mi-evaluacion/evidencia-sistema`).then((r) => (r[0] ? toEvidenciaSistema(r[0]) : null))

/** `GET /mi-evaluacion/evidencia-sistema` (D.7.SIS.1): resumen de Seguimiento de la enseñanza del período vigente. */
export function useEvidenciaSistemaQuery(enabled: boolean) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.evidenciaSistema, queryFn: fetchEvidenciaSistema, enabled })
}

interface ResumenSistemaRow {
  fk_evidencia: number
  periodo: string
  indicadores: ResumenSistemaAdjuntado["indicadores"] | null
}

export const fetchResumenesSistema = (evaluacionId: number) =>
  evalCol
    .getRows<ResumenSistemaRow>(`${BASE_DESEMPENO}/evaluaciones/${evaluacionId}/resumenes-sistema`)
    .then((rows) => rows.map((r): ResumenSistemaAdjuntado => ({ fkEvidencia: r.fk_evidencia, periodo: r.periodo, indicadores: r.indicadores ?? [] })))

/** `GET /evaluaciones/:id/resumenes-sistema` (D.2.FIC.3a): los resúmenes que el evaluado adjuntó a su carpeta. */
export function useResumenesSistemaQuery(evaluacionId: number) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.resumenesSistema(evaluacionId), queryFn: () => fetchResumenesSistema(evaluacionId) })
}
