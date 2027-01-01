import { useCallback } from "react"

import { useAlternativaQuery } from "@/features/gestion-estudiantil/prevencion/api/query/use-alternativa-query"
import type { ValoracionDetalle } from "@/features/gestion-estudiantil/prevencion/api/types"
import { useDialogosPrevencion } from "@/features/gestion-estudiantil/prevencion/components/dialogos/use-dialogos-prevencion"
import { useNavegacionPrevencion } from "@/features/gestion-estudiantil/prevencion/hooks/use-navegacion-prevencion"

/** Navegación y diálogo de anulación del detalle de una valoración. */
export function useValoracionDetalle(v: ValoracionDetalle) {
  const { irPlan } = useNavegacionPrevencion()
  const dialogos = useDialogosPrevencion()
  const { abrir } = dialogos
  const anular = useCallback(
    () => abrir({ dialogo: "anular-valoracion", valoracionId: v.id, estudiante: v.estudiante_nombre }),
    [abrir, v.id, v.estudiante_nombre],
  )
  const alternativa = useAlternativaQuery(v.id).data
  const accionAlternativa = useCallback(
    (dialogo: "iniciar-alternativa" | "cancelar-alternativa") =>
      abrir({ dialogo, valoracionId: v.id, estudiante: v.estudiante_nombre, alternativa: alternativa?.alternativa_educativa ?? "" }),
    [abrir, v.id, v.estudiante_nombre, alternativa?.alternativa_educativa],
  )
  const verPlan = useCallback(() => {
    if (v.fk_tprevencion_plan != null) irPlan(v.fk_tprevencion_plan)
  }, [irPlan, v.fk_tprevencion_plan])
  const acordarAlternativa = useCallback(
    () => abrir({ dialogo: "acordar-alternativa", valoracionId: v.id, estudiante: v.estudiante_nombre, fechaValoracion: v.fecha }),
    [abrir, v.id, v.estudiante_nombre, v.fecha],
  )
  return { verPlan, anular, alternativa, accionAlternativa, acordarAlternativa, dialogos: dialogos.dialogos }
}
