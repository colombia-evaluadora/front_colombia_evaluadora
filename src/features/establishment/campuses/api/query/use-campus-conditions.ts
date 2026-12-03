import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { proveedorMeta } from "@/lib/offline/query-meta"

import { campusKeys } from "@/features/establishment/campuses/api/query-keys"
import type { CampusConditionsDetail } from "@/features/establishment/campuses/api/types/campus"
import {
  toCampusConditions,
  type CampusConditionsRow,
} from "@/features/establishment/campuses/lib/conditions"

/**
 * `GET /establecimientos/sedes/:ID/condiciones` (sso V449): condiciones de la sede (formato de sede del
 * SIMPADE), otras plantas físicas y si el establecimiento es No oficial. Sin filas (sede borrada), vacías.
 */
export async function fetchCampusConditions(id: number): Promise<CampusConditionsDetail> {
  const [row] = await evalCol.getRows<CampusConditionsRow>(
    `/establecimientos/sedes/${id}/condiciones`,
  )
  return { conditions: toCampusConditions(row), nonOfficial: row?.no_oficial === true }
}

export function useCampusConditionsQuery(id: number | null) {
  return useQuery({
    queryKey: campusKeys.condiciones(id),
    meta: proveedorMeta(),
    queryFn: () => fetchCampusConditions(id as number),
    enabled: Boolean(id),
  })
}
