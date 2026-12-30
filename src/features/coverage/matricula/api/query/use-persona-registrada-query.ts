import { useQuery } from "@tanstack/react-query"

import { matriculaKeys } from "@/features/coverage/matricula/api/query-keys"
import type { PersonaRegistrada } from "@/features/coverage/shared/lib/persona-registrada"
import { evalCol } from "@/lib/eval-col-client"

/** Lo último registrado del estudiante o del acudiente con ese documento (Regla 8); `null` si no existe. */
export function usePersonaRegistradaQuery(documento: string, activa: boolean) {
  return useQuery({
    queryKey: matriculaKeys.personaRegistrada(documento),
    queryFn: async () =>
      (
        await evalCol.getRow<{ datos: PersonaRegistrada | null }>(
          `/cobertura-academica/matricula/persona-registrada?DOCUMENTO=${encodeURIComponent(documento)}`,
        )
      ).datos,
    enabled: activa && documento.length >= 5,
    retry: false,
  })
}
