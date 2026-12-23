import { useQuery } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { useSedeJornadasActivasQuery } from "@/features/establishment/employees/api/query/use-sede-jornadas"
import { useSedeOptionsQuery } from "@/features/establishment/academic-period/api/query/use-sede-options"
import { usePeriodoResolverMatriculaQuery } from "@/features/coverage/matricula/api/query/use-periodo-resolver-matricula"
import { resolverSede } from "@/features/coverage/matricula/utils/sede-matricula"
import type {
  MatriculaDependentCatalogsRequest,
  MatriculaDependentCatalogsResponse,
  MatriculaGradoOption,
  MatriculaGrupoOption,
} from "@/features/coverage/matricula/api/types/matricula"
import { matriculaKeys } from "@/features/coverage/matricula/api/query-keys"


const CATALOG_PAGE_SIZE = 200

// `codigo` (TGRADO.CODIGO) ya es el VALOR del catálogo GRADOS: no hace falta cruzar por nombre.
interface GradoRow {
  id: number
  nombre: string
  codigo: number | string
  total_count: number
}
interface GradosRawResponse {
  rows: GradoRow[]
}

export async function fetchGrados(periodoId: number): Promise<(MatriculaGradoOption & { id: number })[]> {
  const raw = await api.query<GradosRawResponse>(`/eval-col/grados/query/${periodoId}`, {
    FILTRO: null,
    PAGE_INDEX: 0,
    PAGE_SIZE: CATALOG_PAGE_SIZE,
    SORTING_ID: null,
    SORTING_DESC: null,
  })
  return (raw.rows ?? [])
    .map((row) => ({ id: row.id, nombre: row.nombre, valor: Number(row.codigo) }))
    .filter((row) => !Number.isNaN(row.valor))
    .sort((a, b) => a.valor - b.valor)
}

interface GrupoRow {
  id: number
  codigo: string
  jornada_name: string
  total_count: number
}
interface GruposRawResponse {
  rows: GrupoRow[]
}

export async function fetchGrupos(gradoId: number, jornadaName?: string): Promise<MatriculaGrupoOption[]> {
  const raw: GruposRawResponse = await api.post(`/eval-col/grados/${gradoId}/grupos/query`, {
    PAGE_INDEX: "0",
    PAGE_SIZE: String(CATALOG_PAGE_SIZE),
  })
  let rows = raw.rows ?? []
  if (jornadaName) {
    rows = rows.filter((row) => row.jornada_name === jornadaName)
  }
  return rows.map((row) => ({ id: row.id, codigo: row.codigo }))
}


export function useMatriculaDependentCatalogsQuery(
  params: MatriculaDependentCatalogsRequest & {
    /** El filtro del listado elige el periodo; sin él se resuelve el vigente de sede y jornada. */
    periodoId?: number | null
  },
) {
  const { campusId, campus, shift, grade, periodoId: periodoElegido } = params

  const { data: sedes } = useSedeOptionsQuery()
  const sedeId = resolverSede(sedes, { campusId, campus }).sede?.pk_sede

  const { data: jornadasActivas } = useSedeJornadasActivasQuery(sedeId ?? null)
  const shifts = (jornadasActivas ?? []).map((jornada) => jornada.nombre)
  const jornadaId = shift ? jornadasActivas?.find((j) => j.nombre === shift)?.id : undefined

  const {
    data: periodoResuelto,
    isError: isPeriodoError,
    error: periodoError,
  } = usePeriodoResolverMatriculaQuery(
    periodoElegido != null ? null : (sedeId ?? null),
    periodoElegido != null ? null : (jornadaId ?? null),
  )
  const periodoId = periodoElegido ?? periodoResuelto

  const gradosQuery = useQuery({
    queryKey: matriculaKeys.gradosPorPeriodo(periodoId),
    queryFn: () => fetchGrados(periodoId as number),
    enabled: periodoId != null,
    staleTime: 0,
  })
  const grados = gradosQuery.data ?? []
  const grades: MatriculaGradoOption[] = grados.map(({ id: _id, ...grado }) => grado)

  const gradoId = grade != null ? grados.find((g) => g.valor === grade)?.id : undefined

  const gruposQuery = useQuery({
    queryKey: matriculaKeys.gruposPorGrado(gradoId, shift),
    queryFn: () => fetchGrupos(gradoId as number, shift),
    enabled: gradoId != null,
    staleTime: 0,
  })

  return {
    isPending: gradosQuery.isPending || gruposQuery.isPending,
    gradosCargando: gradosQuery.isLoading,
    gruposCargando: gruposQuery.isLoading,
    data: {
      shifts,
      grades,
      groups: gruposQuery.data ?? [],
    } as MatriculaDependentCatalogsResponse,
    isPeriodoError,
    periodoError,
    sedeId: sedeId ?? null,
    jornadaId: jornadaId ?? null,
  }
}
