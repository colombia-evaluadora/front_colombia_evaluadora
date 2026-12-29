import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { cuestionarioEstudianteKeys } from "@/features/comunicaciones/cuestionario/api/query-keys"
import type { CuestionarioEstudiante, IntentoEstudiante } from "@/features/comunicaciones/cuestionario/api/types"

export const BASE_CUESTIONARIO_ESTUDIANTE = "/planeador/estudiante"

export function useCuestionarioEstudianteQuery(actividadId: number) {
  return useQuery({
    queryKey: cuestionarioEstudianteKeys.inicio(actividadId),
    // El back envuelve el JSON en la columna que lo nombra (`{ cuestionario }`, `{ intento }`).
    queryFn: async () =>
      (
        await evalCol.getRow<{ cuestionario: CuestionarioEstudiante }>(
          `${BASE_CUESTIONARIO_ESTUDIANTE}/actividades/${actividadId}/cuestionario`,
        )
      ).cuestionario,
    enabled: Boolean(actividadId),
  })
}

export function useIntentoEstudianteQuery(pkIntento: number) {
  return useQuery({
    queryKey: cuestionarioEstudianteKeys.intento(pkIntento),
    queryFn: async () =>
      (await evalCol.getRow<{ intento: IntentoEstudiante }>(`${BASE_CUESTIONARIO_ESTUDIANTE}/cuestionario/intentos/${pkIntento}`))
        .intento,
    enabled: Boolean(pkIntento),
    // El reloj y el estado los dicta el servidor: se relee al volver a la pestaña.
    refetchOnWindowFocus: true,
  })
}
