import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { inicioKeys } from "@/features/inicio/api/query-keys"
import { BASE_INICIO } from "@/features/inicio/api/query/use-inicio-query"
import { toDesglose, type DesgloseRow } from "@/features/inicio/api/rows"
import type { AgrupacionDesglose, Desglose, OpcionFiltro } from "@/features/inicio/api/types/inicio"

interface EstudiantesDesgloseRow extends DesgloseRow {
  /** Columna y fila de origen («Faltan por matricular · Fundación Educativa del Caribe»). */
  titulo: string
  /** Cantidad y corte («58 estudiantes · corte 30/04/2027»). */
  descripcion: string | null
  /** Sedes y grados de los estudiantes de la celda, para los filtros. */
  sedes?: OpcionFiltro[] | null
  grados?: OpcionFiltro[] | null
}

export interface EstudiantesDesglose extends Desglose {
  titulo: string
  descripcion: string | null
  sedes: OpcionFiltro[]
  grados: OpcionFiltro[]
}

/** La fila y la agrupación y los filtros del desglose de origen: con ellos el back rehace la misma celda. */
export interface ParametrosEstudiantesDesglose {
  clave: number
  agruparPor?: AgrupacionDesglose | null
  filtros?: Record<string, number[]>
  /** Nombre o documento buscado. */
  texto?: string
  sede?: number | null
  grado?: number | null
  page: number
  pageSize: number
}

export const fetchEstudiantesDesglose = (
  codigo: string,
  { clave, agruparPor, filtros, texto, sede, grado, page, pageSize }: ParametrosEstudiantesDesglose,
) =>
  evalCol
    .postRows<EstudiantesDesgloseRow>(`${BASE_INICIO}/indicadores/${encodeURIComponent(codigo)}/desglose/estudiantes`, {
      CLAVE: clave,
      AGRUPAR_POR: agruparPor ?? null,
      FILTROS: filtros ?? {},
      TEXTO: texto ?? "",
      SEDE: sede ?? null,
      GRADO: grado ?? null,
      PAGE_INDEX: page,
      PAGE_SIZE: pageSize,
    })
    .then((r): EstudiantesDesglose => {
      const row = r[0]
      if (!row) throw new Error("desglose/estudiantes: respuesta sin filas")
      return {
        ...toDesglose(row),
        titulo: row.titulo,
        descripcion: row.descripcion,
        sedes: row.sedes ?? [],
        grados: row.grados ?? [],
      }
    })

/**
 * `POST …/desglose/estudiantes`: los estudiantes de una celda del desglose (H.1.IND.3, «Faltan por matricular» de un
 * oferente). Es la única lista con nombres del Inicio y la ven solo los roles con acceso a la vista de origen.
 */
export function useEstudiantesDesgloseQuery(codigo: string, params: ParametrosEstudiantesDesglose, { enabled = true } = {}) {
  return useQuery({
    queryKey: inicioKeys.estudiantesDesglose(codigo, params),
    queryFn: () => fetchEstudiantesDesglose(codigo, params),
    enabled,
    placeholderData: (prev) => prev,
  })
}
