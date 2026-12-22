import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { cuestionarioEstudianteKeys } from "@/features/comunicaciones/cuestionario/api/query-keys"
import type { CuestionarioEstudiante, IntentoEstudiante } from "@/features/comunicaciones/cuestionario/api/types"

export const BASE_CUESTIONARIO_ESTUDIANTE = "/planeador/estudiante"

export function useCuestionarioEstudianteQuery(actividadId: number) {
  return useQuery({
    queryKey: cuestionarioEstudianteKeys.inicio(actividadId),
    queryFn: () =>
      evalCol.getRow<CuestionarioEstudiante>(`${BASE_CUESTIONARIO_ESTUDIANTE}/actividades/${actividadId}/cuestionario`),
    enabled: Boolean(actividadId),
  })
}

export function useIntentoEstudianteQuery(pkIntento: number) {
  return useQuery({
    queryKey: cuestionarioEstudianteKeys.intento(pkIntento),
    queryFn: () => evalCol.getRow<IntentoEstudiante>(`${BASE_CUESTIONARIO_ESTUDIANTE}/cuestionario/intentos/${pkIntento}`),
    enabled: Boolean(pkIntento),
    // El reloj y el estado los dicta el servidor: se relee al volver a la pestaña.
    refetchOnWindowFocus: true,
  })
}
