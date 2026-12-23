import { useQuery } from "@tanstack/react-query"

import { paths } from "@/config/paths"
import { prevencionKeys } from "@/features/gestion-estudiantil/prevencion/api/query-keys"
import { fetchGestionAlertasContador } from "@/features/gestion-estudiantil/prevencion/api/query/use-gestion-alertas-query"
import { isUnder } from "@/features/navigation/lib/route-access"

const PREVENCION = paths.app.prevencionRetencion.getHref()
const CADA_CINCO_MINUTOS = 5 * 60_000

export interface ContadorMenu {
  cantidad: number
  /** Lo que cuenta, para el lector de pantalla: «4 gestiones de alerta por atender». */
  descripcion: string
}

/**
 * Números junto a un ítem del menú, por URL del ítem. Hoy solo «Prevención y retención» (Gestión Estudiantil, 9.11): gestiones de
 * alerta donde el usuario es Responsable, Pendientes o vencidas. Comparte la consulta con la pestaña, así que las dos cambian a
 * la vez; sin ninguna, o si la consulta falla, el ítem va sin número.
 */
export function useContadoresMenu(urls: string[]): Record<string, ContadorMenu> {
  const url = urls.find((u) => isUnder(PREVENCION, u) && isUnder(u, PREVENCION))
  const { data } = useQuery({
    queryKey: prevencionKeys.gestionAlertasContador,
    queryFn: fetchGestionAlertasContador,
    enabled: url != null,
    retry: false,
    staleTime: 30_000,
    refetchInterval: CADA_CINCO_MINUTOS,
  })
  if (!url || !data) return {}
  return {
    [url]: { cantidad: data, descripcion: data === 1 ? "1 gestión de alerta por atender" : `${data} gestiones de alerta por atender` },
  }
}
