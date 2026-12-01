import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { toPageCount } from "@/lib/pagination"

import { useSedesGeQuery } from "@/features/gestion-estudiantil/commons/api/use-opciones-ge"
import { orientacionKeys } from "@/features/gestion-estudiantil/inclusion/orientacion/api/query-keys"

/** G.4.ORI.BAP.4 (SSO#1137): estudiantes con BAP reportada por importación. Menú oculto INCLUSION_BAP_IMPORTADA. */
const BASE = "/gestion-estudiantil/inclusion/bap-importada"

export const MENU_BAP_IMPORTADA = "INCLUSION_BAP_IMPORTADA"

export interface BapImportadaRow {
  id: number
  matricula_id: number
  documento: string
  estudiante: string
  grado: string
  grupo: string
  sede: string
  condicion: string
  fecha: string
  /** TLISTA_VALOR.VALOR de ESTADO_REVISION_BAP_IMPORTADA. */
  estado: string
  /** Nombre del estado: viene de la lista, no se rotula en el cliente. */
  estado_nombre: string
  revisada_en: string | null
  total_count: number
}

export interface BapImportadaResumen {
  pendientes: number
  revisadas: number
  descartadas: number
}

export interface BapImportadaParams {
  estado: string
  search: string
  pageIndex: number
  pageSize: number
}

const key = (...p: unknown[]) => [...orientacionKeys.all, "bap-importada", ...p] as const

/** El establecimiento sale de las sedes del usuario, como en las demás pantallas de GE. */
export function useEstablecimientoBap() {
  const sedes = useSedesGeQuery()
  return sedes.data?.[0]?.establecimientoId ?? null
}

export function useBapImportadaResumenQuery(establecimiento: number | null, enabled: boolean) {
  return useQuery({
    queryKey: key("resumen", establecimiento),
    queryFn: () => evalCol.getRows<BapImportadaResumen>(`${BASE}/resumen?ESTABLECIMIENTO=${establecimiento}`).then((r) => r[0]),
    enabled: enabled && establecimiento != null,
  })
}

export function useBapImportadaQuery(establecimiento: number | null, p: BapImportadaParams) {
  return useQuery({
    queryKey: key("lista", establecimiento, p),
    queryFn: async () => {
      const q = new URLSearchParams({ ESTABLECIMIENTO: String(establecimiento), PAGEINDEX: String(p.pageIndex), PAGESIZE: String(p.pageSize) })
      if (p.estado) q.set("ESTADO", p.estado)
      if (p.search.trim()) q.set("BUSCAR", p.search.trim())
      const rows = await evalCol.getRows<BapImportadaRow>(`${BASE}?${q}`)
      const totalCount = rows[0]?.total_count ?? 0
      return { rows, totalCount, pageCount: toPageCount(totalCount, p.pageSize) }
    },
    enabled: establecimiento != null,
    placeholderData: keepPreviousData,
  })
}

type Respuesta = { id?: number; estado?: string; mensaje?: string; datos?: { id: number; estado: string; mensaje: string } }

/** `POST /:ID/revisar` y `/:ID/descartar`: responden `{id, estado, mensaje}`. Solo en línea. */
export function useResolverBapImportada(accion: "revisar" | "descartar") {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => evalCol.postRow<Respuesta>(`${BASE}/${id}/${accion}`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key() }),
  })
}

export const mensajeResolucion = (r: Respuesta) => r.datos?.mensaje ?? r.mensaje
