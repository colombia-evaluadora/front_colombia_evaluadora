import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

/** Opciones de los filtros de las pestañas: salen de los datos de los establecimientos del usuario. */
export interface FiltrosComplementaria {
  anios: string[]
  grados: string[]
  especialidades: string[]
}

const VACIO: FiltrosComplementaria = { anios: [], grados: [], especialidades: [] }

export function useFiltrosComplementariaQuery() {
  return useQuery({
    queryKey: ["matricula-complementaria", "filtros"] as const,
    queryFn: async () => ({
      ...VACIO,
      ...(await evalCol.getRow<Partial<FiltrosComplementaria>>("/cobertura-academica/matricula-complementaria/filtros")),
    }),
    staleTime: 5 * 60_000,
  })
}

/** Items de un filtro con la opción «Todos/Todas» primero. */
export const itemsFiltro = (todos: string, valores: string[] | undefined) => [
  { value: "", label: todos },
  ...(valores ?? []).map((v) => ({ value: v, label: v })),
]
