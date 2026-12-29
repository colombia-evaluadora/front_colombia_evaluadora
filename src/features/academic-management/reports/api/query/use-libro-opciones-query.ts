import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

interface OpcionLibroRow {
  fk_tgrupo: number
  grupo: string
  fk_tasignatura: number
  asignatura: string
  fk_tperiodo_evaluacion: number
  periodo: string
}

export interface OpcionLibro {
  grupoId: number
  grupo: string
  asignaturaId: number
  asignatura: string
  periodoId: number
  periodo: string
}

/** `POST /informes/libro-opciones`: la carga evaluativa del usuario (Regla 53); vacía = no ve la pestaña. */
export function useLibroOpcionesQuery() {
  return useQuery({
    queryKey: ["informes", "libro-opciones"] as const,
    queryFn: async (): Promise<OpcionLibro[]> => {
      const rows = await evalCol.postRows<OpcionLibroRow>("/informes/libro-opciones", {})
      return rows.map((r) => ({
        grupoId: r.fk_tgrupo,
        grupo: r.grupo,
        asignaturaId: r.fk_tasignatura,
        asignatura: r.asignatura,
        periodoId: r.fk_tperiodo_evaluacion,
        periodo: r.periodo,
      }))
    },
    staleTime: 1000 * 60,
  })
}
