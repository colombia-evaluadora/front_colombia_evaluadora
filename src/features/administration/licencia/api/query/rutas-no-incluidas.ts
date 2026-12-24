import { queryOptions, type QueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { cuelgaDeAlguna } from "@/features/navigation/lib/route-access"

import { licenciaKeys } from "@/features/administration/licencia/api/query-keys"

/** Vistas de los módulos que la licencia no incluye; vacío si la instalación no exige licencia. */
export const rutasNoIncluidasQueryOptions = queryOptions({
  queryKey: licenciaKeys.rutasNoIncluidas,
  queryFn: async () => {
    const filas = await evalCol.getRows<{ path: string }>("/licencia/rutas-no-incluidas", { background: true })
    return filas.map((fila) => fila.path)
  },
  staleTime: 5 * 60_000,
  // La usa el guard: sin red debe fallar enseguida, no quedar en pausa.
  networkMode: "always",
})

/** Solo elige la página de bloqueo: si la consulta falla, la vista sigue bloqueada con «Sin acceso». */
export async function esVistaNoIncluida(queryClient: QueryClient, pathname: string): Promise<boolean> {
  const rutas = await queryClient.fetchQuery(rutasNoIncluidasQueryOptions).catch(() => [])
  return cuelgaDeAlguna(pathname, rutas)
}
