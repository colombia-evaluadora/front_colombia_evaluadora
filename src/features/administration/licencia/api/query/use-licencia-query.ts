import { useQuery } from "@tanstack/react-query"
import type { AxiosRequestConfig } from "axios"

import { evalCol } from "@/lib/eval-col-client"

import { licenciaKeys } from "@/features/administration/licencia/api/query-keys"
import type { Licencia } from "@/features/administration/licencia/api/types"
import type { Resultado } from "@/features/administration/listas-valor/api/types/lista-valor"

export async function fetchLicencia(config?: AxiosRequestConfig): Promise<Licencia> {
  const [row] = await evalCol.getRows<Resultado<Licencia>>("/licencia", config)
  return row.resultado
}

export function useLicenciaQuery() {
  return useQuery({ queryKey: licenciaKeys.detalle, queryFn: () => fetchLicencia() })
}

/** Para Inicio: el 404 de una instalación sin licencia no es un error que mostrar. */
export function useLicenciaDeFondoQuery(enabled: boolean) {
  return useQuery({
    queryKey: licenciaKeys.detalle,
    queryFn: () => fetchLicencia({ background: true }),
    enabled,
    retry: false,
  })
}
