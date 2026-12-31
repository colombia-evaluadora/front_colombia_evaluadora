import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { citacionesKeys } from "@/features/gestion-estudiantil/citaciones/api/query-keys"
import type { EstudianteProceso } from "@/features/gestion-estudiantil/convivencia/api/query/use-proceso-apertura-query"

/** Estudiantes a los que quien actúa puede citar; el backend exige 2 a 100 caracteres. */
export function useEstudiantesCitacionQuery(search: string) {
  const texto = search.trim().slice(0, 100)
  return useQuery({
    queryKey: [...citacionesKeys.all, "estudiantes", texto] as const,
    queryFn: () =>
      evalCol.getRows<EstudianteProceso>(
        `/gestion-estudiantil/citaciones/opciones/estudiantes?SEARCH=${encodeURIComponent(texto)}&LIMITE=20`,
      ),
    enabled: texto.length >= 2,
    staleTime: 30_000,
  })
}
