import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import { toEvidenciaSistema, type EvidenciaSistemaRow } from "@/features/evaluacion-desempeno/api/rows"

export const fetchEvidenciaSistema = () =>
  evalCol.getRows<EvidenciaSistemaRow>(`${BASE_DESEMPENO}/mi-evaluacion/evidencia-sistema`).then((r) => (r[0] ? toEvidenciaSistema(r[0]) : null))

/** `GET /mi-evaluacion/evidencia-sistema` (D.7.SIS.1): resumen de Seguimiento de la enseñanza del período vigente. */
export function useEvidenciaSistemaQuery(enabled: boolean) {
  return useQuery({ queryKey: desempenoKeys.evaluaciones.evidenciaSistema, queryFn: fetchEvidenciaSistema, enabled })
}
