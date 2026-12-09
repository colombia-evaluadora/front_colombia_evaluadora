import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

/** Fila de `fn_observacion_general_portal_estudiantes` (sso V636): `GET /portal/mis-estudiantes`. */
interface EstudiantePortalRow {
  fk_tmatricula: number
  estudiante_nombre: string
  grado_grupo: string | null
  establecimiento_nombre: string | null
  anio: number | null
  es_propia: boolean | null
}

/** Una matrícula activa del estudiante que la cuenta acompaña (o la propia, si es estudiante). */
export interface EstudiantePortal {
  matriculaId: number
  nombre: string
  /** "6°A". */
  gradoGrupo: string
  establecimiento: string
  anio: number | null
  esPropia: boolean
}

const toEstudiantePortal = (row: EstudiantePortalRow): EstudiantePortal => ({
  matriculaId: row.fk_tmatricula,
  nombre: row.estudiante_nombre,
  gradoGrupo: row.grado_grupo ?? "",
  establecimiento: row.establecimiento_nombre ?? "",
  anio: row.anio,
  esPropia: row.es_propia === true,
})

export const misEstudiantesQueryKey = ["portal", "mis-estudiantes"] as const

/**
 * Selector «Estudiante» del portal (W.*): las matrículas activas de las que el usuario es acudiente, las del
 * período más reciente primero. El back solo devuelve las del propio usuario.
 */
export function useMisEstudiantesQuery(enabled = true) {
  return useQuery({
    queryKey: misEstudiantesQueryKey,
    queryFn: async () =>
      (await evalCol.getRows<EstudiantePortalRow>("/portal/mis-estudiantes")).map(
        toEstudiantePortal,
      ),
    enabled,
    staleTime: 5 * 60_000,
  })
}
