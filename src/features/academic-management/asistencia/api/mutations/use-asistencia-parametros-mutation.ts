import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { asistenciaKeys } from "@/features/academic-management/asistencia/api/query-keys"
import { RUTA_PARAMETROS } from "@/features/academic-management/asistencia/api/query/use-asistencia-parametros-query"

/** `PUT /asistencias/parametros` (V793): rige para los cálculos posteriores y queda en la Bitácora. */
export function useGuardarAsistenciaParametros() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ sede, umbral }: { sede: number; umbral: number }) =>
      evalCol.putRow(RUTA_PARAMETROS, { SEDE: sede, UMBRAL_AUSENTISMO_CRONICO: umbral }),
    onSuccess: (_r, { sede }) => queryClient.invalidateQueries({ queryKey: asistenciaKeys.parametros(sede) }),
  })
}
