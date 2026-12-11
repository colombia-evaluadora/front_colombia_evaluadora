import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"

import { informesKeys } from "@/features/academic-management/reports/api/query-keys"
import type {
  EstadoPeriodo,
  PrevisualizacionDefinitivas,
} from "@/features/academic-management/reports/api/types"

interface PrevisualizacionRow {
  grupo: string
  periodo: string
  estado_periodo: EstadoPeriodo
  estudiantes: number | string
  asignaturas: number | string
  asignaturas_con_nota_completa: number | string
  solicitudes_pendientes:
    | {
        pk: number
        actividad_o_sesion: string
        asignatura: string
        tipo: string
        por_decidir: number
        total: number
      }[]
    | null
  sin_calificar:
    | {
        fk_tmatricula: number
        estudiante: string
        fk_tasignatura: number
        asignatura: string
        causa_codigo: string
        causa: string
        consecuencia: string
      }[]
    | null
  puede_guardar: boolean
  motivo_no_puede: string | null
}

function toPrevisualizacion(row: PrevisualizacionRow): PrevisualizacionDefinitivas {
  return {
    grupo: row.grupo,
    periodo: row.periodo,
    estadoPeriodo: row.estado_periodo,
    estudiantes: Number(row.estudiantes),
    asignaturas: Number(row.asignaturas),
    asignaturasConNotaCompleta: Number(row.asignaturas_con_nota_completa),
    solicitudesPendientes: (row.solicitudes_pendientes ?? []).map((s) => ({
      id: s.pk,
      actividadOSesion: s.actividad_o_sesion,
      asignatura: s.asignatura,
      tipo: s.tipo,
      porDecidir: s.por_decidir,
      total: s.total,
    })),
    sinCalificar: (row.sin_calificar ?? []).map((n) => ({
      matriculaId: n.fk_tmatricula,
      estudiante: n.estudiante,
      asignaturaId: n.fk_tasignatura,
      asignatura: n.asignatura,
      causaCodigo: n.causa_codigo,
      causa: n.causa,
      consecuencia: n.consecuencia,
    })),
    puedeGuardar: row.puede_guardar,
    motivoNoPuede: row.motivo_no_puede,
  }
}

export interface PrevisualizarDefinitivasParams {
  grupoId: number
  periodoId: number
}

/** `POST /informes/definitivas/previsualizar` (DEF.1/DEF.2): lo que mostrará el modal
 *  «Guardar definitivas». No escribe; se pide al abrir el modal (`enabled`). */
export function usePrevisualizarDefinitivasQuery(params: PrevisualizarDefinitivasParams | null, enabled = true) {
  return useQuery({
    queryKey: params
      ? informesKeys.previsualizar(params)
      : ([...informesKeys.definitivas(), "previsualizar", "none"] as const),
    queryFn: async () =>
      toPrevisualizacion(
        await evalCol.postRow<PrevisualizacionRow>("/informes/definitivas/previsualizar", {
          FK_TGRUPO: params!.grupoId,
          FK_TPERIODO_EVALUACION: params!.periodoId,
        }),
      ),
    enabled: enabled && params !== null,
    // Las solicitudes cambian mientras alguien las resuelve: siempre fresco al abrir.
    staleTime: 0,
  })
}
