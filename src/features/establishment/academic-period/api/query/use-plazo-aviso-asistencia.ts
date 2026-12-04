import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { unwrapRow } from "@/lib/response-envelope"

import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

/** Plazos del calendario del período, en días hábiles (Sección 5.8). Viven en el
 *  período (sso V542.9) y se leen y cambian junto al calendario (`/calendario/:ID/...`):
 *  - aviso: días que una clase puede seguir sin asistencia antes del aviso al
 *    docente y al Supervisor de sede (Regla 109.3).
 *  - ausencia: días que tiene el acudiente para informar una ausencia en el portal
 *    (Gestión Académica, Regla 123). */
export interface PlazosCalendario {
  aviso: number
  ausencia: number
  /** Plazo para registrar la asistencia de la entidad territorial (Cobertura 3.10); solo se lee. */
  territorial?: number | null
}

interface PlazosRow {
  plazo_aviso_asistencia: number
  plazo_ausencia_acudiente: number | null
  plazo_territorial?: number | null
}

export async function fetchPlazoAvisoAsistencia(academicPeriodId: number): Promise<PlazosCalendario> {
  const raw = await api.get<{ rows: PlazosRow[] }>(
    `/eval-col/calendario/${academicPeriodId}/plazo-aviso-asistencia`,
  )
  const row = unwrapRow<PlazosRow>(raw)
  return {
    aviso: Number(row.plazo_aviso_asistencia),
    ausencia: Number(row.plazo_ausencia_acudiente ?? 3),
    territorial: row.plazo_territorial != null ? Number(row.plazo_territorial) : null,
  }
}

export function usePlazoAvisoAsistenciaQuery(academicPeriodId: number) {
  return useQuery({
    queryKey: academicPeriodKeys.academicCalendar.plazoAviso(academicPeriodId),
    queryFn: () => fetchPlazoAvisoAsistencia(academicPeriodId),
  })
}

export function useSavePlazoAvisoAsistencia(academicPeriodId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (plazos: PlazosCalendario) =>
      api.patch(`/eval-col/calendario/${academicPeriodId}/plazo-aviso-asistencia`, {
        PLAZO: plazos.aviso,
        PLAZO_AUSENCIA: plazos.ausencia,
      }),
    onSuccess: (_data, plazos) => {
      // Sin esto los campos muestran el valor viejo hasta que vuelve el refetch.
      queryClient.setQueryData<PlazosCalendario>(
        academicPeriodKeys.academicCalendar.plazoAviso(academicPeriodId),
        (prev) => ({ ...plazos, territorial: prev?.territorial }),
      )
      queryClient.invalidateQueries({ queryKey: academicPeriodKeys.academicCalendar.byPeriod(academicPeriodId) })
    },
  })
}
