import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { inicioKeys } from "@/features/inicio/api/query-keys"
import { BASE_INICIO, perfilQuery } from "@/features/inicio/api/query/use-inicio-query"
import { toPersonalizable, type PersonalizableRow } from "@/features/inicio/api/rows"

export const fetchPersonalizacion = () =>
  evalCol.getRows<PersonalizableRow>(`${BASE_INICIO}/personalizacion${perfilQuery()}`).then((rows) => rows.map(toPersonalizable))

/** `GET /inicio/personalizacion`: el catálogo del rol con la preferencia de la persona (Reglas 49 y 50). */
export function usePersonalizacionQuery({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: inicioKeys.personalizacionPerfil(), queryFn: fetchPersonalizacion, enabled })
}
