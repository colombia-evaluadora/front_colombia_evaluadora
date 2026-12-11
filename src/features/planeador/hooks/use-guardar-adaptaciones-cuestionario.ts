import { useCallback } from "react"

import { getErrorMessage } from "@/lib/api-client"
import {
  useGuardarAdaptacionCuestionarioMutation,
  useQuitarAdaptacionCuestionarioMutation,
} from "@/features/planeador/api/mutations/use-cuestionario-mutaciones"
import type { Actividad, Adaptacion } from "@/features/planeador/api/types/actividad"
import type { CuestionarioAdaptacion } from "@/features/planeador/api/types/cuestionario"
import { planAdaptacionesCuestionario } from "@/features/planeador/lib/adaptacion-cuestionario"
import { NOMBRE_INSTRUMENTO_CUESTIONARIO } from "@/features/planeador/lib/cuestionario-validaciones"

/**
 * Adaptaciones del cuestionario por estudiante: endpoints propios, después del PUT del cuestionario (que debe existir).
 * Devuelve el motivo del backend si falló, o `null`.
 */
export function useGuardarAdaptacionesCuestionario() {
  const { mutateAsync: guardar } = useGuardarAdaptacionCuestionarioMutation()
  const { mutateAsync: quitar } = useQuitarAdaptacionCuestionarioMutation()

  return useCallback(
    async (
      actividadId: number,
      values: Actividad,
      origen: { iniciales: Adaptacion[]; asignados: Actividad["estudiantesAsignados"]; guardadas: CuestionarioAdaptacion[] },
    ): Promise<string | null> => {
      if (!values.esEvaluativa || values.instrumento !== NOMBRE_INSTRUMENTO_CUESTIONARIO) return null
      const plan = planAdaptacionesCuestionario(
        actividadId,
        values.adaptaciones,
        origen.iniciales,
        origen.asignados,
        origen.guardadas,
      )
      try {
        for (const pkTactividadEstudiante of plan.quitar) await quitar({ actividadId, pkTactividadEstudiante })
        for (const input of plan.guardar) await guardar(input)
        if (plan.sinAplicar.length === 0) return null
        const n = plan.sinAplicar.length
        return `${n} ${n === 1 ? "estudiante recién asignado" : "estudiantes recién asignados"} no ${n === 1 ? "tiene" : "tienen"} aún la adaptación: guarde de nuevo para aplicarla`
      } catch (error) {
        return getErrorMessage(error)
      }
    },
    [guardar, quitar],
  )
}
