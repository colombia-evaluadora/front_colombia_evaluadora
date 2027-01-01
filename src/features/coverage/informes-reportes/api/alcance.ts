import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { useContextoTerritorialQuery } from "@/features/coverage/inscripcion-reservas/api/query/use-territorial-query"
import { informesKeys } from "@/features/coverage/informes-reportes/api/informes"

interface Opcion {
  value: string
  label: string
}

/** Municipios y establecimientos del alcance: los mismos que ofrece Estudiantes fuera de matrícula. */
export function useAlcanceInforme(enabled = true) {
  const { data: territorial } = useContextoTerritorialQuery()
  const { data: alcance } = useQuery({
    queryKey: [...informesKeys.all, "fuera-matricula-opciones"] as const,
    queryFn: async () => {
      const [fila] = await evalCol.getRows<{ opciones: { establecimientos: Opcion[]; municipios: Opcion[] } }>(
        "/informes-reportes/fuera-matricula/opciones",
      )
      return fila?.opciones
    },
    staleTime: 5 * 60_000,
    enabled,
  })
  return {
    municipios: alcance?.municipios ?? [],
    establecimientos: alcance?.establecimientos ?? [],
    /** La entidad territorial o quien tiene varios establecimientos asignados. */
    veVarios: Boolean(territorial) || (alcance?.establecimientos.length ?? 0) > 1,
  }
}
