import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import type { MutationConfig } from "@/lib/react-query"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { useMutacion } from "@/features/evaluacion-desempeno/api/mutations/evaluaciones"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"

const URL = `${BASE_DESEMPENO}/mi-evaluacion/evidencia-sistema`

/** Adjuntar el resumen como evidencia (D.7.SIS.2): tipo y fecha los fija el back. */
export const adjuntarEvidenciaSistema = (v: { competencias: number[]; descripcion: string }) =>
  evalCol.postRow<{ id: number }>(URL, { COMPETENCIAS: v.competencias, DESCRIPCION: v.descripcion.trim() })

export const useAdjuntarEvidenciaSistema = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof adjuntarEvidenciaSistema> } = {}) =>
  useMutacion(adjuntarEvidenciaSistema, desempenoKeys.evaluaciones.all, mutationConfig)

/** No adjuntar (D.7.SIS.1): el resumen del período no pasa a la carpeta. */
export const descartarEvidenciaSistema = () => evalCol.putRow<{ id: number }>(`${URL}/descartar`)

export const useDescartarEvidenciaSistema = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof descartarEvidenciaSistema> } = {}) =>
  useMutacion(descartarEvidenciaSistema, desempenoKeys.evaluaciones.all, mutationConfig)
