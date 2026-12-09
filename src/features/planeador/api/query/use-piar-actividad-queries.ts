import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

/** Ajuste del PIAR sugerido para una adaptación del Bloque 6 (`GET .../:ID/sugerencias-piar`). */
export interface SugerenciaPiar {
  fk_tpiar_ajuste: number
  fk_tmatricula: number
  estudiante_nombre: string
  tipo_adaptacion: string
  especificacion: string | null
  descripcion: string
  /** Tipo de ajuste del PIAR (Evaluativo, Didáctico…): distinto del Tipo de adaptación. */
  tipo_ajuste: string
  transversal: boolean
  meta: string | null
  recursos: string | null
}

/** Adaptación de la actividad ligada a un ajuste del PIAR (`GET .../:ID/piar-vinculos`); BL6.5 con `modificado`. */
export interface VinculoPiar {
  indice: number
  pk_tactividad_adaptacion: number
  fk_tpiar_ajuste: number
  fk_tmatricula: number
  ajuste_planeado: string | null
  ajuste_actual: string | null
  tipo_ajuste_actual: string | null
  modificado: boolean
}

export function useSugerenciasPiarQuery(actividadId: number) {
  return useQuery({
    queryKey: ["planeador", "sugerencias-piar", actividadId],
    queryFn: () => evalCol.getRows<SugerenciaPiar>(`/planeador/actividades/${actividadId}/sugerencias-piar`),
    enabled: actividadId > 0,
    staleTime: 60_000,
  })
}

export function usePiarVinculosQuery(actividadId: number) {
  return useQuery({
    queryKey: ["planeador", "piar-vinculos", actividadId],
    queryFn: () => evalCol.getRows<VinculoPiar>(`/planeador/actividades/${actividadId}/piar-vinculos`),
    enabled: actividadId > 0,
  })
}
