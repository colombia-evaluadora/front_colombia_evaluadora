import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { cuestionarioEstudianteKeys } from "@/features/comunicaciones/cuestionario/api/query-keys"
import { BASE_CUESTIONARIO_ESTUDIANTE as BASE } from "@/features/comunicaciones/cuestionario/api/query/use-cuestionario-estudiante-query"
import type { IntentoEstudiante, RespuestaIntento } from "@/features/comunicaciones/cuestionario/api/types"

export function useIniciarIntento(actividadId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => evalCol.postRow<{ pkIntento: number }>(`${BASE}/actividades/${actividadId}/cuestionario/intentos`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cuestionarioEstudianteKeys.inicio(actividadId) }),
  })
}

/** Guardado automático: el servidor devuelve la hora de recepción. */
export function useResponderPregunta(pkIntento: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (r: RespuestaIntento) =>
      evalCol.putRow<{ guardadoEn: string }>(`${BASE}/cuestionario/intentos/${pkIntento}/respuestas/${r.pkPregunta}`, {
        OPCIONES: r.opciones,
        TEXTO: r.texto,
      }),
    onSuccess: ({ guardadoEn }, r) =>
      queryClient.setQueryData<IntentoEstudiante>(cuestionarioEstudianteKeys.intento(pkIntento), (prev) =>
        prev
          ? {
              ...prev,
              guardadoEn,
              preguntas: prev.preguntas.map((p) =>
                p.pkPregunta === r.pkPregunta ? { ...p, respuestaOpciones: r.opciones, respuestaTexto: r.texto } : p,
              ),
            }
          : prev,
      ),
  })
}

export function useFinalizarIntento(pkIntento: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => evalCol.postRow<IntentoEstudiante>(`${BASE}/cuestionario/intentos/${pkIntento}/finalizar`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cuestionarioEstudianteKeys.all }),
  })
}
