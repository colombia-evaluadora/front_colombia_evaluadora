import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import type { SolicitudPendiente, SolicitudPendienteRow } from "@/features/planeador/api/types/aprobacion"

export function toSolicitudPendiente(row: SolicitudPendienteRow): SolicitudPendiente {
  return {
    pkSolicitud: row.pk_tsolicitud_aprobacion,
    tipo: row.tipo,
    tipoNombre: row.tipo_nombre ?? row.tipo,
    estado: row.estado,
    grupo: row.grupo,
    asignatura: row.asignatura,
    actividad: row.actividad,
    solicitante: row.solicitante,
    fechaSolicitud: row.fecha_solicitud.slice(0, 10),
    lote: row.lote ?? row.pk_tsolicitud_aprobacion,
    loteTotal: row.lote_total ?? 1,
    lotePorDecidir: row.lote_por_decidir ?? 1,
    puedeResolver: row.puede_resolver === true,
    origen: row,
  }
}

async function fetchSolicitudesPendientes(): Promise<SolicitudPendiente[]> {
  const rows = await evalCol.getRows<SolicitudPendienteRow>("/aprobaciones/pendientes")
  return rows.map(toSolicitudPendiente)
}

/** Sin `enabled` en el aviso de Informes: un 403 (sin permiso de aprobar) no debe pintar nada. */
export function useSolicitudesPendientesQuery(enabled = true) {
  return useQuery({
    // Aprobar necesita red: sin ella la pantalla no queda "incompleta".
    meta: { offlineOptional: true },
    queryKey: planeadorKeys.aprobaciones.pendientes(),
    queryFn: fetchSolicitudesPendientes,
    enabled,
    retry: false,
  })
}
