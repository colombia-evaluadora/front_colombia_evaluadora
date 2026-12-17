import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { licenciaKeys } from "@/features/administration/licencia/api/query-keys"
import type { Licencia } from "@/features/administration/licencia/api/types"
import type { Resultado } from "@/features/administration/listas-valor/api/types/lista-valor"

export async function fetchLicencia(): Promise<Licencia> {
  const [row] = await evalCol.getRows<Resultado<Licencia>>("/licencia")
  return row.resultado
}

export function useLicenciaQuery() {
  return useQuery({ queryKey: licenciaKeys.all, queryFn: fetchLicencia })
}
