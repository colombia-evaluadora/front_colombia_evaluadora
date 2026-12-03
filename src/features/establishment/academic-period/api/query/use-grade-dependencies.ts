import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

interface GradeDependenciesRow {
  nombre: string
  matriculas: number
  inscripciones: number
  reservas: number
  asignaciones: number
  registros_gestion: number
}

// Lo que impide eliminar un grado (`fn_grado_dependencias`, Regla 97). Con todo
// en 0 se puede: sus grupos, horarios y plan se van con él.
export interface GradeDependencies {
  matriculas: number
  inscripciones: number
  reservas: number
  asignaciones: number
  registrosGestion: number
}

export const hasGradeDependencies = (d: GradeDependencies) => Object.values(d).some((n) => n > 0)

async function fetchGradeDependencies(id: number): Promise<GradeDependencies> {
  const [row] = await evalCol.getRows<GradeDependenciesRow>(`/grados/${id}/dependencias`)
  return {
    matriculas: Number(row?.matriculas ?? 0),
    inscripciones: Number(row?.inscripciones ?? 0),
    reservas: Number(row?.reservas ?? 0),
    asignaciones: Number(row?.asignaciones ?? 0),
    registrosGestion: Number(row?.registros_gestion ?? 0),
  }
}

export function useGradeDependenciesQuery(id: number, enabled: boolean) {
  return useQuery({
    queryKey: academicPeriodKeys.grades.dependencies(id),
    queryFn: () => fetchGradeDependencies(id),
    enabled,
    staleTime: 0,
  })
}
