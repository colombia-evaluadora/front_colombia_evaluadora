import { useMutation, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api-client"

import { asistenciaKeys } from "@/features/academic-management/asistencia/api/query-keys"

/** Respuesta de `POST /asistencias/avisos/:ID/aceptar` y `.../rechazar` (sso V868). */
type RespuestaAviso = { rows?: { id: number }[] } | { id: number } | { id: number }[]

function leerId(raw: RespuestaAviso): number {
  if (Array.isArray(raw)) return raw[0]?.id ?? 0
  if ("id" in raw) return raw.id
  return raw.rows?.[0]?.id ?? 0
}

/**
 * Regla 123: acepta el aviso de ausencia. El back deja la ausencia
 * Justificada con la fuente «Aviso del acudiente en el portal» sin cambiar el
 * tipo de asistencia (sigue siendo N, se ve N·J).
 */
export async function aceptarAvisoAusencia(id: number): Promise<number> {
  const raw = await api.post<RespuestaAviso>(`/eval-col/asistencias/avisos/${id}/aceptar`)
  return leerId(raw)
}

/**
 * Regla 123: rechaza el aviso con el motivo (5 a 200 caracteres) que ve el
 * acudiente. La ausencia sigue sin justificar.
 */
export async function rechazarAvisoAusencia(id: number, motivo: string): Promise<number> {
  const raw = await api.post<RespuestaAviso>(`/eval-col/asistencias/avisos/${id}/rechazar`, {
    MOTIVO: motivo.trim(),
  })
  return leerId(raw)
}

/** Aceptar un aviso deja la ausencia justificada: la tabla del grupo cambia. */
export function useAceptarAvisoMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: aceptarAvisoAusencia,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: asistenciaKeys.all })
    },
  })
}

/** Rechazar un aviso saca el aviso de la cola; la ausencia no cambia. */
export function useRechazarAvisoMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) => rechazarAvisoAusencia(id, motivo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: asistenciaKeys.all })
    },
  })
}
