import { optionsTerm, optionTerm, type QueryOption, type QuerySyntax } from "@/components/search/query-syntax"

import type { CurricularReferenceFiltersFormInput } from "@/features/academic-management/curricular-references/api/schema"

export const ESTADO_OPTIONS: QueryOption[] = [
  { value: "true", label: "Activo" },
  { value: "false", label: "Inactivo" },
]

/** Sintaxis del buscador del listado: cada filtro del panel tiene su término. */
export function curricularReferenceSearchSyntax(
  educationLevelOptions: QueryOption[],
  pedagogicalApproachOptions: QueryOption[],
): QuerySyntax<CurricularReferenceFiltersFormInput> {
  return {
    empty: { search: "", educationLevels: [], pedagogicalApproaches: [], evaluationTypes: [], active: "" },
    freeText: { key: "texto", field: "search" },
    terms: [
      optionsTerm("nivel", "educationLevels", educationLevelOptions),
      optionsTerm("enfoque", "pedagogicalApproaches", pedagogicalApproachOptions),
      optionTerm("estado", "active", ESTADO_OPTIONS),
    ],
  }
}
