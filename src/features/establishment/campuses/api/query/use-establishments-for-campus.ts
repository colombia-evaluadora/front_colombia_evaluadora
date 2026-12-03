import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { campusKeys } from "@/features/establishment/campuses/api/query-keys"
import type { EstablishmentOption } from "@/features/establishment/campuses/api/types/campus"

/**
 * Establecimientos donde el usuario puede crear sedes
 * (`GET /establecimientos/sedes/establecimientos-disponibles`, sso V449): el
 * selector de Nueva sede. Usa el mismo permiso que el alta, así que no ofrece un
 * EE que al guardar se rechace. Las demás pantallas siguen con
 * `useEstablishmentsOptionsQuery` (todos los EE que el usuario ve).
 */
export async function fetchEstablishmentsForCampus(): Promise<EstablishmentOption[]> {
  const rows = await evalCol.getRows<{ id: number; name: string; no_oficial?: boolean | null; pagina_web?: boolean | null }>(
    "/establecimientos/sedes/establecimientos-disponibles",
  )
  // no_oficial (sso V448): solo entonces la sede nueva ofrece Otras plantas físicas.
  // pagina_web (sso V448): solo entonces las TIC ofrecen «Página web».
  return rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    nonOfficial: row.no_oficial === true,
    websiteRegistered: row.pagina_web === true,
  }))
}

export function useEstablishmentsForCampusQuery(enabled = true) {
  return useQuery({
    queryKey: campusKeys.establecimientosDisponibles(),
    queryFn: fetchEstablishmentsForCampus,
    enabled,
  })
}
