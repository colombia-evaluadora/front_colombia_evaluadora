import { useMutation, useQueryClient } from "@tanstack/react-query"
import { writeConfig, type WriteRequest } from "@/lib/offline/outbox/write-request"

import { api } from "@/lib/api-client"
import type { MutationConfig } from "@/lib/react-query"
import { invalidarVinculoActividadUnidad } from "@/features/planeador/api/query/invalidar-listados-actividades"

// `PATCH`, no `DELETE` — mismo motor que el resto de soft-deletes del
// Planeador. Sin body: el `:actividadId` en el path alcanza.
/** Salida de `fn_unidad_actividad_desvincular`: peso que quedó libre y aviso del backend (solo si la unidad pondera). */
export interface UnlinkActividadResultado {
  porcentajeLibre: number | null
  aviso: string | null
}

interface UnlinkRow {
  porcentaje_libre?: number | null
  aviso?: string | null
}

export async function unlinkActividadUnidad(
  actividadId: number,
  req?: WriteRequest,
): Promise<UnlinkActividadResultado> {
  const respuesta = await api.patch<UnlinkRow | { rows?: UnlinkRow[] } | UnlinkRow[] | undefined>(
    `/eval-col/planeador/unidades/actividades/${actividadId}`,
    undefined,
    writeConfig(req),
  )
  const filas = Array.isArray(respuesta) ? respuesta : ((respuesta as { rows?: UnlinkRow[] } | undefined)?.rows ?? [respuesta])
  const fila = (filas[0] ?? {}) as UnlinkRow
  return { porcentajeLibre: fila.porcentaje_libre ?? null, aviso: fila.aviso ?? null }
}

interface UseUnlinkActividadUnidadOptions {
  mutationConfig?: MutationConfig<typeof unlinkActividadUnidad>
}

/**
 * Desvincula una actividad de su unidad: `FK_TUNIDAD`/`PONDERACION` quedan
 * en NULL y vuelve a aparecer como huérfana (`GET /actividades/huerfanas`).
 */
export function useUnlinkActividadUnidad({ mutationConfig }: UseUnlinkActividadUnidadOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: (actividadId: number) => unlinkActividadUnidad(actividadId),
    onSuccess: (data, actividadId, ...rest) => {
      invalidarVinculoActividadUnidad(queryClient, actividadId)
      onSuccess?.(data, actividadId, ...rest)
    },
    ...restConfig,
  })
}
