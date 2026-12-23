import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { seguimientoKeys } from "@/features/portal/seguimiento/api/query-keys"
import { FAMILIA_BASE } from "@/features/portal/seguimiento/familia/api/query/use-familia-queries"

/** Guardar y confirmar (W.15): `DATOS` es JSONB y viaja como string JSON; el guardado deja la caracterización Confirmada. */
export function useGuardarFamilia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ matriculaId, datos }: { matriculaId: number; datos: Record<string, unknown> }) =>
      evalCol.putRow<{ id: number; estado: string }>(FAMILIA_BASE, { MATRICULA: matriculaId, DATOS: JSON.stringify(datos) }),
    onSuccess: (_d, { matriculaId }) =>
      queryClient.invalidateQueries({ queryKey: seguimientoKeys.familia.detalle(matriculaId) }),
  })
}
