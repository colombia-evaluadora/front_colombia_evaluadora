import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { invalidarMatriculas } from "@/features/coverage/matricula/api/query-keys"
import {
  RESERVAS_BASE,
  reservasCupoKeys,
} from "@/features/coverage/inscripcion-reservas/api/query/use-reservas-cupo-query"

export interface AsignarGrupoLoteInput {
  reservaIds: string[]
  grupoId: number
}

/**
 * Asignar grupo por lote (3.6): `POST /reservas-cupo/asignar-grupo` con todas las reservas. El back
 * (`fn_reserva_asignar_grupo_interno`) es atómico: crea una matrícula Cursando por reserva con lo de
 * su matrícula de origen, o ninguna si falla una (cupo, ventana de fechas, grado distinto).
 * A diferencia del individual no se editan datos: lo que falte se completa en Editar matrícula.
 */
export async function asignarGrupoLote({ reservaIds, grupoId }: AsignarGrupoLoteInput): Promise<number> {
  const row = await evalCol.postRow<{ datos: { matriculas: { reserva: number; matricula: number }[] } }>(
    `${RESERVAS_BASE}/asignar-grupo`,
    { RESERVAS: reservaIds.map(Number), FK_TGRUPO: grupoId },
  )
  return row.datos?.matriculas?.length ?? 0
}

export function useAsignarGrupoLote() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: asignarGrupoLote,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reservasCupoKeys.all })
      invalidarMatriculas(queryClient)
    },
  })
}
