import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { mapParametros } from "@/features/academic-management/seguimiento-ensenanza/api/mappers"
import { seguimientoKeys } from "@/features/academic-management/seguimiento-ensenanza/api/query-keys"
import { RUTA_PARAMETROS } from "@/features/academic-management/seguimiento-ensenanza/api/query/use-seguimiento-parametros-query"
import type {
  ParametrosEficiencia,
  SeguimientoParametrosDto,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"

interface GuardarParametrosInput {
  diasAsistencia: number
  diasEvaluaciones: number
}

/** `PUT /seguimiento-ensenanza/parametros`: rige para los registros posteriores. 22023 si no son enteros de 1 a 10. */
export function useGuardarParametrosEficiencia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ diasAsistencia, diasEvaluaciones }: GuardarParametrosInput): Promise<ParametrosEficiencia> =>
      evalCol
        .putRow<SeguimientoParametrosDto>(RUTA_PARAMETROS, {
          DIAS_ASISTENCIA: diasAsistencia,
          DIAS_EVALUACIONES: diasEvaluaciones,
        })
        .then(mapParametros),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: seguimientoKeys.parametros() }),
  })
}
