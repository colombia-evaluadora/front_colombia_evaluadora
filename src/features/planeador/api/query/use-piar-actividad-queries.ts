import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

/** Ajuste del PIAR sugerido para una adaptación del Bloque 6 (`GET /planeador/piar-sugerencias`). */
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

/** Contexto del Bloque 1: sirve igual antes de guardar la actividad que al editarla. */
export interface ContextoPiar {
  grupoId: number | undefined
  asignaturaId: number | undefined
  matriculas: number[]
}

export function useSugerenciasPiarQuery({ grupoId, asignaturaId, matriculas }: ContextoPiar) {
  const csv = [...matriculas].sort((a, b) => a - b).join(",")
  return useQuery({
    queryKey: ["planeador", "sugerencias-piar", grupoId, asignaturaId, csv],
    queryFn: () =>
      evalCol.getRows<SugerenciaPiar>(
        `/planeador/piar-sugerencias?GRUPO=${grupoId}&ASIGNATURA=${asignaturaId}&MATRICULAS=${csv}`,
      ),
    enabled: !!grupoId && !!asignaturaId && csv !== "",
    staleTime: 60_000,
  })
}

/** Matrículas del grupo con PIAR Vigente: la marca «PIAR» de «¿A quién se aplica?». */
export function useMatriculasConPiarQuery(grupoId: number | undefined) {
  return useQuery({
    queryKey: ["planeador", "matriculas-piar", grupoId],
    queryFn: async () => {
      const rows = await evalCol.getRows<{ fk_tmatricula: number; piar_vigente: boolean }>(
        `/planeador/actividades/estudiantes-grupo?GRUPO=${grupoId}`,
      )
      return rows.filter((r) => r.piar_vigente).map((r) => r.fk_tmatricula)
    },
    enabled: !!grupoId,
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
