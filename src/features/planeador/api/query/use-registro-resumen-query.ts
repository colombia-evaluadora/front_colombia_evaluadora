import { useQuery } from "@tanstack/react-query"

import { env } from "@/config/env"
import { evalCol } from "@/lib/eval-col-client"
import { estudiantesMeta } from "@/lib/offline/query-meta"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import type { RegistroResumen, RegistroResumenRow } from "@/features/planeador/api/types/registro-resultados"

export function toRegistroResumen(row: RegistroResumenRow): RegistroResumen {
  return {
    registrados: row.registrados ?? 0,
    total: row.total ?? 0,
    sinRegistro: row.sin_registro ?? 0,
    completada: row.completada === true,
    puedeMarcarCompletada: row.puede_marcar_completada === true,
    periodoCalificable: row.periodo_calificable !== false,
    periodoNombre: row.periodo_nombre ?? null,
    esRecuperacion: row.es_recuperacion === true,
    notaMaximaRecuperacion: row.nota_maxima_recuperacion ?? null,
    requiereAprobacion: row.requiere_aprobacion === true,
    sinEnviar: row.sin_enviar ?? 0,
    conResultado: row.con_resultado ?? 0,
    noCursando: row.no_cursando ?? 0,
    pendientesAprobacion: row.pendientes_aprobacion ?? 0,
    tieneEspacio: row.tiene_espacio === true,
  }
}

async function fetchRegistroResumen(id: number): Promise<RegistroResumen> {
  const row = await evalCol.getRow<RegistroResumen | RegistroResumenRow>(
    `/planeador/actividades/${id}/registro-resumen`,
  )
  if (env.ENABLE_API_MOCKING) return row as RegistroResumen
  return toRegistroResumen(row as RegistroResumenRow)
}

export function useRegistroResumenQuery(actividadId: number | undefined) {
  return useQuery({
    meta: estudiantesMeta(),
    queryKey:
      actividadId !== undefined
        ? planeadorKeys.actividad.registroResumen(actividadId)
        : planeadorKeys.actividad.registroResumen("none"),
    queryFn: () => fetchRegistroResumen(actividadId!),
    enabled: actividadId !== undefined,
    staleTime: 1000 * 30,
  })
}
