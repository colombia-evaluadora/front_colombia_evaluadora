import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { camelizar } from "@/features/coverage/matricula-complementaria/api/convocatorias"

// Mi cuenta › Autorizaciones (W.18.AUT.1; Regla 81): el acudiente autoriza a cada establecimiento a tratar los datos de
// su estudiante. Sin la autorización, el establecimiento ve los datos enmascarados y no puede modificarlos.
// Pendiente en el back (docs/matricula/pendientes-back.md, «Mi cuenta · Autorizaciones»).

const BASE = "/portal/autorizaciones-datos"

export interface AutorizacionEstudiante {
  matricula: number
  estudiante: string
  /** «6°A». */
  grupo: string
  establecimientoId: number
  establecimiento: string
  autorizado: boolean
  /** yyyy-MM-dd; null si no ha autorizado. */
  fecha: string | null
}

const all = ["portal-autorizaciones-datos"] as const

export function useAutorizacionesEstudiantesQuery() {
  return useQuery({
    queryKey: all,
    queryFn: async () => camelizar<AutorizacionEstudiante[]>(await evalCol.getRows(BASE)),
    retry: false,
  })
}

export function useAutorizarEstudiante() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (v: { matricula: number; establecimientoId: number }) =>
      evalCol.postRow(BASE, { MATRICULA: v.matricula, ESTABLECIMIENTO: v.establecimientoId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: all }),
  })
}
