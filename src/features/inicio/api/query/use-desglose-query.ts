import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { inicioKeys } from "@/features/inicio/api/query-keys"
import { BASE_INICIO } from "@/features/inicio/api/query/use-inicio-query"
import { toDesglose, toOpcionesDesglose, type DesgloseRow, type OpcionesDesgloseRow } from "@/features/inicio/api/rows"
import type { ParametrosDesglose } from "@/features/inicio/api/types/inicio"

const base = (codigo: string) => `${BASE_INICIO}/indicadores/${encodeURIComponent(codigo)}/desglose`

export const fetchOpcionesDesglose = (codigo: string) =>
  evalCol.getRows<OpcionesDesgloseRow>(`${base(codigo)}/opciones`).then((r) => {
    const row = r[0]
    if (!row) throw new Error("desglose/opciones: respuesta sin filas")
    return toOpcionesDesglose(row)
  })

/** `GET …/desglose/opciones`: título, corte, filtros del alcance y opciones de Agrupar por (H.1.IND.*). */
export function useOpcionesDesgloseQuery(codigo: string) {
  return useQuery({ queryKey: inicioKeys.desgloseOpciones(codigo), queryFn: () => fetchOpcionesDesglose(codigo) })
}

/** Cuerpo del desglose y de su exportación (mismos filtros y agrupación). */
export const toDesgloseBody = (p: ParametrosDesglose) => ({
  FILTROS: p.filtros,
  AGRUPAR_POR: p.agruparPor,
  MOSTRAR: p.mostrar,
  // Solo los desgloses con buscador declaran TEXTO (el validador rechaza hojas no declaradas).
  ...(p.texto != null ? { TEXTO: p.texto } : {}),
  ...(p.ciclo != null ? { CICLO: p.ciclo } : {}),
  PAGE_INDEX: p.page,
  PAGE_SIZE: p.pageSize,
})

export const fetchDesglose = (codigo: string, params: ParametrosDesglose) =>
  evalCol.postRows<DesgloseRow>(base(codigo), toDesgloseBody(params)).then((r) => {
    const row = r[0]
    if (!row) throw new Error("desglose: respuesta sin filas")
    return toDesglose(row)
  })

/** `POST …/desglose`: la tabla agrupada con su fila Total. */
export function useDesgloseQuery(codigo: string, params: ParametrosDesglose, { enabled = true } = {}) {
  return useQuery({
    queryKey: inicioKeys.desglose(codigo, params),
    queryFn: () => fetchDesglose(codigo, params),
    enabled,
    placeholderData: (prev) => prev,
  })
}
