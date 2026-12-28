import { useQuery } from "@tanstack/react-query"

import { fetchEntorno } from "@/lib/cupo-licencia"

import { licenciaKeys } from "@/features/administration/licencia/api/query-keys"

/** Finalidad de esta instalación (Servicio de Licencias, Regla 23); no cambia durante la sesión. */
export function useEntornoQuery() {
  return useQuery({ queryKey: licenciaKeys.entorno, queryFn: fetchEntorno, staleTime: Infinity })
}
