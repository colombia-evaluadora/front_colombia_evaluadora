import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { HISTORIA } from "@/features/gestion-estudiantil/inclusion/historia/api/types"
import { historiaKeys } from "@/features/gestion-estudiantil/inclusion/historia/api/use-historia-query"

/** Cada escritura recalcula lista, resumen y detalle: las banderas `puede_*` y los faltantes cambian. */
function useEscribir<V>(enviar: (v: V) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn: enviar, onSuccess: () => queryClient.invalidateQueries({ queryKey: historiaKeys.all }) })
}

/** HIS.3 */
export const useCambiarCustodia = () =>
  useEscribir(({ id, funcionario }: { id: number; funcionario: number }) => evalCol.put(`${HISTORIA}/${id}/custodia`, { FK_FUNCIONARIO: funcionario }))

/** HIS.4 */
export const useConfirmarRecepcion = () =>
  useEscribir(({ id, observacion }: { id: number; observacion: string }) =>
    evalCol.postWriteRows(`${HISTORIA}/${id}/recepcion`, { OBSERVACION: observacion.trim() || null }),
  )

/** HIS.5 */
export const useRegistrarEntrega = () =>
  useEscribir(({ id, fecha, medio, otro }: { id: number; fecha: string; medio: number; otro: string | null }) =>
    evalCol.postWriteRows(`${HISTORIA}/${id}/entrega`, { FECHA_ENTREGA: fecha, FK_MEDIO: medio, OTRO_MEDIO: otro }),
  )
