import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { encuestasPortalKeys } from "@/features/portal/encuestas/api/query-keys"
import { ENCUESTAS_PORTAL_BASE } from "@/features/portal/encuestas/api/query/use-encuesta-query"
import type { RespuestaEncuesta } from "@/features/portal/encuestas/api/types"

export const toRespuestaBody = (r: RespuestaEncuesta) => ({
  MATRICULA: r.matriculaId,
  RESPUESTAS: Object.entries(r.respuestas).map(([afirmacion, respuesta]) => ({
    AFIRMACION: Number(afirmacion),
    FK_TLV_RESPUESTA: respuesta,
  })),
  COMENTARIOS: r.comentarios.trim() || null,
})

/** `POST /portal/encuestas/:ID/respuestas`: una sola vez (409 si ya respondió); después la encuesta queda respondida. */
export function useResponderEncuesta() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (r: RespuestaEncuesta) =>
      evalCol.postRow(`${ENCUESTAS_PORTAL_BASE}/${r.encuestaId}/respuestas`, toRespuestaBody(r)),
    onSuccess: (_d, r) =>
      queryClient.invalidateQueries({ queryKey: encuestasPortalKeys.detalle(r.encuestaId, r.matriculaId) }),
  })
}
