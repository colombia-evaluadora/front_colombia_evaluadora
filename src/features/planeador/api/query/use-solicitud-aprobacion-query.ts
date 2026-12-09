import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import type { SolicitudAprobacion } from "@/features/planeador/api/types/aprobacion"

async function fetchSolicitudAprobacion(id: number): Promise<SolicitudAprobacion> {
  const { solicitud } = await evalCol.getRow<{ solicitud: SolicitudAprobacion }>(`/aprobaciones/${id}`)
  return solicitud
}

export function useSolicitudAprobacionQuery(id: number | undefined) {
  return useQuery({
    meta: { offlineOptional: true },
    queryKey: planeadorKeys.aprobaciones.detalle(id ?? "none"),
    queryFn: () => fetchSolicitudAprobacion(id!),
    enabled: id !== undefined,
    retry: false,
  })
}
