import { useMutation } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"
import { downloadReport } from "@/lib/report-client"

import {
  usePrevencionMutation,
  type MutationCfg,
} from "@/features/gestion-estudiantil/prevencion/api/mutations/use-prevencion-mutation"
import { BASE_PREVENCION } from "@/features/gestion-estudiantil/prevencion/api/query/use-tablero-query"
import type {
  GuardarParametroIndicadorInput,
  IndicadoresExtraedadFilters,
  ResultadoEscritura,
} from "@/features/gestion-estudiantil/prevencion/api/types"

/** `PUT /indicadores/extraedad/parametros` (PREVENCION_IND_PARAM/EDITAR): rige para lo que se calcule después. */
const guardarParametroIndicador = (input: GuardarParametroIndicadorInput) =>
  evalCol.putRow<ResultadoEscritura>(`${BASE_PREVENCION}/indicadores/extraedad/parametros`, input)

export const useGuardarParametroIndicador = ({ mutationConfig }: MutationCfg<typeof guardarParametroIndicador> = {}) =>
  usePrevencionMutation(guardarParametroIndicador, mutationConfig)

/** Excel de los indicadores de extraedad: lo arma reporting-service con los mismos filtros de las tarjetas. */
const exportarExtraedad = (filters: IndicadoresExtraedadFilters) =>
  downloadReport("prevencion-indicadores-extraedad", { format: "excel", filters })

export function useExportarIndicadoresExtraedad({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof exportarExtraedad> } = {}) {
  return useMutation({ mutationFn: exportarExtraedad, ...mutationConfig })
}
