import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { informesKeys } from "@/features/academic-management/reports/api/query-keys"
import { toOrigen, type RawOrigenNota } from "@/features/coverage/matricula/api/query/use-notas-homologadas"

export interface HomologadaOrigenParams {
  matriculaId: number
  /** `pk` de la nota homologada (`TMATRICULA_NOTA_HOMOLOGADA`). */
  notaHomologadaId: number
}

/** `POST /informes/homologada/origen` (DEF.3): de dónde sale una nota homologada, con el
 *  gate de Informes. Mismo JSON que la ruta de Matrícula: se reutiliza su mapeo. */
export function useHomologadaOrigenQuery(params: HomologadaOrigenParams | null) {
  return useQuery({
    queryKey: params
      ? informesKeys.homologadaOrigen(params)
      : ([...informesKeys.homologada(), "origen", "none"] as const),
    queryFn: async () => {
      const row = await evalCol.postRow<{ origen: RawOrigenNota }>("/informes/homologada/origen", {
        FK_TMATRICULA: params!.matriculaId,
        FK_TMATRICULA_NOTA_HOMOLOGADA: params!.notaHomologadaId,
      })
      return toOrigen(row.origen)
    },
    enabled: params !== null,
  })
}
