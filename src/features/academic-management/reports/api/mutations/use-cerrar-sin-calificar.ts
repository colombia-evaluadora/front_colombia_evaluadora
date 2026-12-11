import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { informeGrupoQueryKeyPrefix } from "@/features/academic-management/reports/api/query/use-informe-grupo-query"
import { informesKeys } from "@/features/academic-management/reports/api/query-keys"
import type { CierreSinCalificar } from "@/features/academic-management/reports/api/types"

interface CierreSinCalificarRow {
  pk_tasignatura_cierre_sin_calificar: number
  fk_tmatricula: number
  fk_tasignatura: number
  asignatura: string
  motivo: string
}

export interface CerrarSinCalificarInput {
  matriculaId: number
  asignaturaId: number
  /** 10 a 500 caracteres; el backend lo valida (400). */
  motivo: string
}

async function cerrarSinCalificar(input: CerrarSinCalificarInput): Promise<CierreSinCalificar> {
  const row = await evalCol.postRow<CierreSinCalificarRow>("/informes/cierre/sin-calificar", {
    FK_TMATRICULA: input.matriculaId,
    FK_TASIGNATURA: input.asignaturaId,
    MOTIVO: input.motivo.trim(),
  })
  return {
    id: row.pk_tasignatura_cierre_sin_calificar,
    matriculaId: row.fk_tmatricula,
    asignaturaId: row.fk_tasignatura,
    asignatura: row.asignatura,
    motivo: row.motivo,
  }
}

/** `POST /informes/cierre/sin-calificar` (CIE.3): cierra la asignatura de un estudiante como
 *  Sin calificar en el año. 403 si no es Rector o Gestor administrativo; 409 si ya estaba cerrada. */
export function useCerrarSinCalificarMutation({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof cerrarSinCalificar> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: cerrarSinCalificar,
    onSuccess: (result, variables, ...rest) => {
      queryClient.invalidateQueries({ queryKey: informesKeys.cierre() })
      queryClient.invalidateQueries({ queryKey: informesKeys.pendientes() })
      queryClient.invalidateQueries({ queryKey: informeGrupoQueryKeyPrefix() })
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}
