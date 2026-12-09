import { useQuery } from "@tanstack/react-query"

import { env } from "@/config/env"
import { evalCol } from "@/lib/eval-col-client"
import { estudiantesMeta } from "@/lib/offline/query-meta"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import type { Participacion, ParticipacionRow } from "@/features/planeador/api/types/registro-resultados"

export function toParticipacion(row: ParticipacionRow): Participacion {
  return {
    id: row.pk_tmensaje,
    origen: row.origen,
    tema: row.tema ?? null,
    contenido: row.oculto ? null : (row.contenido ?? null),
    oculto: row.oculto === true,
    creadoEn: row.creado_en,
  }
}

async function fetchParticipaciones(estudianteId: number): Promise<Participacion[]> {
  if (env.ENABLE_API_MOCKING) return []
  const rows = await evalCol.getRows<ParticipacionRow>(
    `/planeador/actividades/estudiantes/${estudianteId}/participaciones`,
  )
  return rows.map(toParticipacion)
}

/** Participaciones (chat y foro) del estudiante en el espacio de la actividad, de solo lectura. */
export function useParticipacionesEstudianteQuery(estudianteId: number | undefined) {
  return useQuery({
    meta: estudiantesMeta(),
    queryKey: planeadorKeys.actividad.participaciones(estudianteId ?? "none"),
    queryFn: () => fetchParticipaciones(estudianteId!),
    enabled: estudianteId !== undefined,
    staleTime: 1000 * 30,
  })
}
