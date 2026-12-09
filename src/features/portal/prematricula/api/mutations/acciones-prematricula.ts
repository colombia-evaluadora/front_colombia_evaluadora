import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"
import { prematriculaKeys } from "@/features/portal/prematricula/api/query-keys"
import { PREMATRICULA_BASE } from "@/features/portal/prematricula/api/query/use-prematricula-query"

/** Cada acción cambia la reserva de la matrícula: se invalida su prematrícula. */
function useAccion<T extends { matriculaId: number }>(accion: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: accion,
    onSuccess: (_d, { matriculaId }) =>
      queryClient.invalidateQueries({ queryKey: prematriculaKeys.detalle(matriculaId) }),
  })
}

/**
 * Confirmar la prematrícula (W.5.PRE.1): crea o actualiza la reserva y queda Confirmada por el acudiente.
 * Multipart por el soporte del traslado: file-service lo guarda y el endpoint une su id al JSON de TRASLADO.
 */
export const useGuardarPrematricula = () =>
  useAccion(
    ({
      matriculaId,
      body,
      soporte,
    }: {
      matriculaId: number
      body: Record<string, unknown>
      soporte: File | null
    }) =>
      postMultipart(`/eval-col${PREMATRICULA_BASE}/${matriculaId}`, body, {
        SOPORTE_TRASLADO: soporte,
      }),
  )

/** Cancelar prematrícula (W.5.PRE.2a): libera la reserva con La familia desiste; se puede volver a prematricular. */
export const useCancelarPrematricula = () =>
  useAccion(({ matriculaId }: { matriculaId: number }) =>
    evalCol.postRow(`${PREMATRICULA_BASE}/${matriculaId}/cancelar`, {}),
  )

/** Cancelar traslado (W.5.TRA.1): el traslado Pendiente pasa a Cancelado y el estudiante conserva su reserva. */
export const useCancelarTraslado = () =>
  useAccion(({ reservaId }: { matriculaId: number; reservaId: number }) =>
    evalCol.postRow(`/cobertura-academica/reservas-cupo/${reservaId}/traslado/cancelar`, {}),
  )
