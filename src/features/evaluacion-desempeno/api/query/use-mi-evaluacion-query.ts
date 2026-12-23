import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import { toEvaluacionAnterior, toMiEvaluacion, type EvaluacionAnteriorRow, type MiEvaluacionRow } from "@/features/evaluacion-desempeno/api/rows"

// --- Mi evaluación (D.6; contrato §7) ---------------------------------------------------------------------------

/**
 * `GET /mi-evaluacion` (D.6.MIE.1, 2 y 6): la evaluación en curso de la propia persona, con la ficha vista por el
 * evaluado, o null sin evaluación (`rows: []`, estado vacío). Antes de Notificada no trae calificaciones (Regla 3).
 */
export const fetchMiEvaluacion = () =>
  evalCol.getRows<MiEvaluacionRow>(`${BASE_DESEMPENO}/mi-evaluacion`).then((r) => (r[0] ? toMiEvaluacion(r[0]) : null))

export function useMiEvaluacionQuery() {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.miEvaluacion, queryFn: fetchMiEvaluacion })
}

/** `GET /mi-evaluacion/anteriores` (D.6.MIE.11): ciclos En firme propios con su nivel, sin puntajes. */
export const fetchEvaluacionesAnteriores = () =>
  evalCol.getRows<EvaluacionAnteriorRow>(`${BASE_DESEMPENO}/mi-evaluacion/anteriores`).then((r) => r.map(toEvaluacionAnterior))

export function useEvaluacionesAnterioresQuery() {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.anteriores, queryFn: fetchEvaluacionesAnteriores })
}
