import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { postMultipart } from "@/lib/files"
import { unwrapRow, type RowsEnvelope } from "@/lib/response-envelope"
import { cuestionarioEstudianteKeys } from "@/features/comunicaciones/cuestionario/api/query-keys"
import { BASE_CUESTIONARIO_ESTUDIANTE as BASE } from "@/features/comunicaciones/cuestionario/api/query/use-cuestionario-estudiante-query"
import type { IntentoEstudiante, RespuestaIntento } from "@/features/comunicaciones/cuestionario/api/types"

export function useIniciarIntento(actividadId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () =>
      (await evalCol.postRow<{ intento: { pkIntento: number } }>(`${BASE}/actividades/${actividadId}/cuestionario/intentos`))
        .intento,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cuestionarioEstudianteKeys.inicio(actividadId) }),
  })
}

/** Guardado automático: el servidor devuelve la hora de recepción. */
export function useResponderPregunta(pkIntento: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (r: RespuestaIntento) =>
      (
        await evalCol.putRow<{ respuesta: { guardadoEn: string } }>(
          `${BASE}/cuestionario/intentos/${pkIntento}/respuestas/${r.pkPregunta}`,
          {
            OPCIONES: r.opciones,
            TEXTO: r.texto,
            ...(r.archivos && { ARCHIVOS: r.archivos.map((a) => a.pkTarchivo) }),
          },
        )
      ).respuesta,
    onSuccess: ({ guardadoEn }, r) =>
      queryClient.setQueryData<IntentoEstudiante>(cuestionarioEstudianteKeys.intento(pkIntento), (prev) =>
        prev
          ? {
              ...prev,
              guardadoEn,
              preguntas: prev.preguntas.map((p) =>
                p.pkPregunta === r.pkPregunta
                  ? { ...p, respuestaOpciones: r.opciones, respuestaTexto: r.texto, archivos: r.archivos ?? p.archivos }
                  : p,
              ),
            }
          : prev,
      ),
  })
}

/** Paso 1 del adjunto: sube el archivo y devuelve su pk; se asocia al guardar la respuesta. */
export function useSubirArchivoRespuesta(pkIntento: number, pkPregunta: number) {
  return useMutation({
    mutationFn: async (file: File) => {
      const r = await postMultipart<RowsEnvelope<{ fk_tarchivo: number }> | { fk_tarchivo: number }>(
        `/eval-col${BASE}/cuestionario/intentos/${pkIntento}/respuestas/${pkPregunta}/archivo`,
        {},
        { ARCHIVO: file },
      )
      return unwrapRow<{ fk_tarchivo: number }>(r).fk_tarchivo
    },
  })
}

export function useFinalizarIntento(pkIntento: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () =>
      (await evalCol.postRow<{ intento: IntentoEstudiante }>(`${BASE}/cuestionario/intentos/${pkIntento}/finalizar`)).intento,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: cuestionarioEstudianteKeys.all }),
  })
}
