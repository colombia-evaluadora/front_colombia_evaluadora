import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { proveedorMeta } from "@/lib/offline/query-meta"

import { campusKeys } from "@/features/establishment/campuses/api/query-keys"
import { toCampusTic, type CampusTicDetail } from "@/features/establishment/campuses/lib/tic"

/** Fila del GET de TIC (sso V447, `fn_sed_tic_interno`). */
interface CampusTicRow {
  tic: Record<string, unknown> | string | null
  niveles_ofrecidos: number[] | null
  pagina_web: boolean | null
  no_oficial: boolean | null
}

/**
 * `GET /establecimientos/sedes/:ID/tic` (sso V449): las TIC de la sede (C600 módulo VIII) y lo que habilita
 * algunas preguntas: los niveles que ofrece la sede, si el establecimiento registró su página web y el sector.
 */
export async function fetchCampusTic(id: number): Promise<CampusTicDetail> {
  const [row] = await evalCol.getRows<CampusTicRow>(`/establecimientos/sedes/${id}/tic`)
  // Un JSONB puede llegar como texto según el driver.
  const json =
    typeof row?.tic === "string" ? (JSON.parse(row.tic) as Record<string, unknown>) : row?.tic
  return {
    tic: toCampusTic(json),
    offeredLevelIds: (row?.niveles_ofrecidos ?? []).map(Number),
    websiteRegistered: row?.pagina_web === true,
    nonOfficial: row?.no_oficial === true,
  }
}

export function useCampusTicQuery(id: number | null) {
  return useQuery({
    queryKey: campusKeys.tic(id),
    meta: proveedorMeta(),
    queryFn: () => fetchCampusTic(id as number),
    enabled: Boolean(id),
  })
}
