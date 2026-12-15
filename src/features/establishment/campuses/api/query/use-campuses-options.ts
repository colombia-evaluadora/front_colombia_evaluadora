import { proveedorMeta } from "@/lib/offline/query-meta"
import { useQuery } from "@tanstack/react-query"

import { env } from "@/config/env"
import { api } from "@/lib/api-client"
import { apiPath } from "@/lib/api-routes"
import { unwrapRows } from "@/lib/response-envelope"

import type { Campus } from "@/features/establishment/campuses/api/types/campus"
import { campusKeys } from "@/features/establishment/campuses/api/query-keys"

interface CampusesOptionsResult {
  rows: Campus[]
}

/** Fila de `fn_sed_listar_todos` (y de `fn_fun_opciones_sedes`): ya trae el `Campus` completo. */
export interface RealCampusOptionRow {
  pk_sede: number
  codigo: string
  nombre: string
  fk_tlv_zona: number | null
  zona_nombre: string | null
  barrio: string
  comuna: string
  direccion: string
  telefono: string
  fk_establecimiento: number
  estado: "A" | "I"
  jornadas: { id: number; nombre: string; valor: string }[] | null
}

export function toCampus(row: RealCampusOptionRow): Campus {
  return {
    id: row.pk_sede,
    name: row.nombre,
    dane: row.codigo,
    zone: row.fk_tlv_zona
      ? { id: row.fk_tlv_zona, code: String(row.fk_tlv_zona), name: row.zona_nombre ?? "" }
      : null,
    neighborhood: row.barrio,
    commune: row.comuna,
    address: row.direccion,
    phone: row.telefono,
    status: row.estado,
    workSchedules: (row.jornadas ?? []).map((j) => ({ id: Number(j.id), name: j.nombre })),
    establishmentId: row.fk_establecimiento,
  }
}

export async function fetchCampusesOptions(): Promise<Campus[]> {
  if (env.ENABLE_API_MOCKING) {
    const result: CampusesOptionsResult = await api.get("/establishments/campuses/options")
    return result.rows
  }
  const response = (await api.get(
    apiPath("/establishments/campuses/options", "/establecimientos/sedes/opciones"),
  )) as unknown as RealCampusOptionRow[] | { rows: RealCampusOptionRow[] }
  return unwrapRows(response).map(toCampus)
}

export function useCampusesOptionsQuery() {
  return useQuery({
    queryKey: campusKeys.options(),
    meta: proveedorMeta(),
    queryFn: fetchCampusesOptions,
  })
}
