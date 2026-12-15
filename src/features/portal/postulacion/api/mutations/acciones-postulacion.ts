import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { postulacionKeys } from "@/features/portal/postulacion/api/query-keys"
import { POSTULACION_BASE } from "@/features/portal/postulacion/api/query/use-postulacion-query"

/** Cada acción cambia la postulación de la matrícula: se invalida su consulta. */
function useAccion<T extends { matriculaId: number }>(accion: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: accion,
    onSuccess: (_d, { matriculaId }) =>
      queryClient.invalidateQueries({ queryKey: postulacionKeys.detalle(matriculaId) }),
  })
}

/** Enviar postulación (W.6.EST.1): una sola opción; la política de datos se acepta al ingresar. */
export const useEnviarPostulacion = () =>
  useAccion(({ matriculaId, cupoId }: { matriculaId: number; cupoId: number }) =>
    evalCol.postRow(POSTULACION_BASE, { MATRICULA: matriculaId, CUPO: cupoId }),
  )

/** Cambiar cupo (W.6.MOD.1): el establecimiento que recibe queda fijo. */
export const useCambiarCupo = () =>
  useAccion(
    ({ postulacionId, cupoId }: { matriculaId: number; postulacionId: number; cupoId: number }) =>
      evalCol.putRow(`${POSTULACION_BASE}/${postulacionId}/cupo`, { CUPO: cupoId }),
  )

/** Anular postulación (W.6.MOD.2): con un motivo de la lista MOTIVO_ANULACION_POSTULACION. */
export const useAnularPostulacion = () =>
  useAccion(
    ({ postulacionId, motivoId }: { matriculaId: number; postulacionId: number; motivoId: number }) =>
      evalCol.putRow(`${POSTULACION_BASE}/${postulacionId}/anular`, { MOTIVO: motivoId }),
  )
