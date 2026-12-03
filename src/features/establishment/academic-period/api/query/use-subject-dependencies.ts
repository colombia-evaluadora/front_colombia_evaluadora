import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

interface SubjectDependenciesRow {
  grados_plan: string[] | null
  criterios_periodo: boolean
  criterios_grados: string[] | null
}

// `GET /areas/asignaturas/:SUBJECT_ID/dependencias` (Regla 41): lo que impide
// "Eliminar del catálogo": los planes de estudio (grados) que la usan y los
// Criterios de promoción (del período o de un grado) que la tienen en las obligatorias.
export interface SubjectDependencies {
  gradosPlan: string[]
  criteriosPeriodo: boolean
  criteriosGrados: string[]
}

export function hasSubjectDependencies(d: SubjectDependencies) {
  return d.gradosPlan.length > 0 || d.criteriosPeriodo || d.criteriosGrados.length > 0
}

async function fetchSubjectDependencies(subjectId: number): Promise<SubjectDependencies> {
  const [row] = await evalCol.getRows<SubjectDependenciesRow>(`/areas/asignaturas/${subjectId}/dependencias`)
  return {
    gradosPlan: row?.grados_plan ?? [],
    criteriosPeriodo: row?.criterios_periodo === true,
    criteriosGrados: row?.criterios_grados ?? [],
  }
}

export function useSubjectDependenciesQuery(subjectId: number | undefined, enabled: boolean) {
  return useQuery({
    queryKey: academicPeriodKeys.subjectDetails.dependencias(subjectId ?? "none"),
    queryFn: () => fetchSubjectDependencies(subjectId as number),
    enabled: enabled && subjectId != null,
    staleTime: 0,
  })
}
