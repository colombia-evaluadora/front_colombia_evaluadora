import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { GrupoDisponible } from "@/features/coverage/inscripcion-reservas/api/query/use-reserva-ficha-query"
import {
  RESERVAS_BASE,
  reservasCupoKeys,
} from "@/features/coverage/inscripcion-reservas/api/query/use-reservas-cupo-query"

/**
 * Grupos del grado de las reservas marcadas (`/reservas-cupo/grupos-disponibles`, V510). Con varias
 * reservas, `alcanza` dice si el grupo tiene cupo para todas: oficial o contratado según su Tipo de
 * cupo (Regla 76). Cuelga de `reservasCupoKeys.all`: cualquier acción sobre una reserva lo refresca.
 */
export function useGruposLoteQuery(reservas: string[]) {
  const ids = [...reservas].sort()
  return useQuery({
    queryKey: [...reservasCupoKeys.all, "grupos-lote", ids] as const,
    queryFn: async (): Promise<GrupoDisponible[]> => {
      const [row] = await evalCol.postRows<{
        datos: { fkTgrupo: number; grupo: string; cupoLibre: number; cupoContratadoLibre: number; alcanza: boolean }[]
      }>(`${RESERVAS_BASE}/grupos-disponibles`, { RESERVAS: ids.map(Number) })
      return (row?.datos ?? []).map((g) => ({
        id: g.fkTgrupo,
        nombre: g.grupo,
        cupoLibre: g.cupoLibre,
        cupoContratadoLibre: g.cupoContratadoLibre,
        alcanza: g.alcanza,
      }))
    },
    enabled: ids.length > 0,
  })
}
