import { useMutation, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { informeGrupoQueryKeyPrefix } from "@/features/academic-management/reports/api/query/use-informe-grupo-query"
import { informesKeys } from "@/features/academic-management/reports/api/query-keys"
import type {
  ConsolidacionEstudiante,
  ResultadoGuardado,
} from "@/features/academic-management/reports/api/types"

/** Las columnas de `fn_informe_periodo_guardar` (Regla 91), tal cual. */
interface DetalleRow {
  fk_tmatricula: number
  estudiante: string | null
  guardadas: number | string | null
  sin_proyeccion: number | string | null
  promedio: number | string | null
  aprobadas: number | string | null
  reprobadas: number | string | null
  detalle: {
    asignatura: string
    resultado: ResultadoGuardado
    mensaje?: string | null
    nota?: number | string | null
  }[] | null
}

// Los BIGINT/NUMERIC de Postgres pueden llegar como texto: se normalizan acá
// para que quien cuente no tenga que acordarse.
const numero = (valor: number | string | null): number => Number(valor ?? 0) || 0

export function toConsolidacion(row: DetalleRow): ConsolidacionEstudiante {
  return {
    matriculaId: row.fk_tmatricula,
    estudiante: row.estudiante ?? "",
    guardadas: numero(row.guardadas),
    sinProyeccion: numero(row.sin_proyeccion),
    promedio: row.promedio == null ? null : Number(row.promedio),
    aprobadas: row.aprobadas == null ? null : Number(row.aprobadas),
    reprobadas: row.reprobadas == null ? null : Number(row.reprobadas),
    detalle: (row.detalle ?? []).map((d) => ({
      asignatura: d.asignatura,
      resultado: d.resultado,
      mensaje: d.mensaje ?? null,
      nota: d.nota == null ? null : Number(d.nota),
    })),
  }
}

export interface GuardarInformeInput {
  grupoId: number
  /** Un solo período por llamada: consolidar es un acto puntual. */
  periodoId: number
  /** Vacío = todo el grupo. */
  matriculas?: number[]
}

async function guardarInforme(
  input: GuardarInformeInput,
): Promise<ConsolidacionEstudiante[]> {
  const rows = await evalCol.postWriteRows<DetalleRow>("/informes/guardar", {
    FK_TGRUPO: input.grupoId,
    FK_TPERIODO_EVALUACION: input.periodoId,
    MATRICULAS: input.matriculas?.length ? input.matriculas : null,
  })
  return rows.map(toConsolidacion)
}

/** `POST /informes/guardar` — guarda las definitivas de un período (Regla 91): el paso
 *  de proyectada a definitiva. No hay re-guardado: con definitivas ya guardadas el
 *  backend responde 22023. */
export function useGuardarInformeMutation({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof guardarInforme> } = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: guardarInforme,
    onSuccess: (result, variables, ...rest) => {
      queryClient.invalidateQueries({ queryKey: informeGrupoQueryKeyPrefix() })
      queryClient.invalidateQueries({ queryKey: ["informes", "historial"] })
      queryClient.invalidateQueries({ queryKey: informesKeys.definitivas() })
      queryClient.invalidateQueries({ queryKey: informesKeys.pendientes() })
      queryClient.invalidateQueries({ queryKey: informesKeys.cierre() })
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}
