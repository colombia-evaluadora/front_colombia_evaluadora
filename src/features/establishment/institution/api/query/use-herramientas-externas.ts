import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { establishmentKeys } from "@/features/establishment/institution/api/query-keys"
import type { HerramientaExterna } from "@/features/establishment/institution/api/types/herramienta-externa"

/** sso V576.1: la pestaña Herramientas externas (informe, 2.5). Solo backend real. */
export const HERRAMIENTAS_EXTERNAS_BASE = "/herramientas-externas"

interface HerramientaExternaRow {
  fk_tlv_herramienta: number
  codigo: string
  herramienta: string
  pk_configuracion: number | null
  proveedor: string | null
  dominios: string[] | null
  url_crear: string | null
  configurada_por: string | null
  configurado_at: string | null
}

const toHerramientaExterna = (row: HerramientaExternaRow): HerramientaExterna => ({
  herramientaId: row.fk_tlv_herramienta,
  codigo: row.codigo,
  herramienta: row.herramienta,
  configuracionId: row.pk_configuracion ?? null,
  proveedor: row.proveedor,
  dominios: row.dominios ?? [],
  urlCrear: row.url_crear,
  configuradaPor: row.configurada_por,
  configuradoAt: row.configurado_at,
})

async function fetchHerramientasExternas(establecimientoId: number | undefined) {
  // Sin establecimiento, el backend usa el único que gestiona quien consulta.
  const query = establecimientoId != null ? `?establecimiento=${establecimientoId}` : ""
  const rows = await evalCol.getRows<HerramientaExternaRow>(`${HERRAMIENTAS_EXTERNAS_BASE}${query}`)
  return rows.map(toHerramientaExterna)
}

/** `enabled` en false mientras el Superadministrador no elige establecimiento (el backend lo exige). */
export function useHerramientasExternasQuery(
  establecimientoId: number | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: establishmentKeys.herramientas.lista(establecimientoId ?? "propio"),
    queryFn: () => fetchHerramientasExternas(establecimientoId),
    enabled,
  })
}
