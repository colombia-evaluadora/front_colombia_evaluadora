import { useCallback } from "react"

import { getErrorMessage } from "@/lib/api-client"
import { useGuardarCuestionarioMutation } from "@/features/planeador/api/mutations/use-cuestionario-mutaciones"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import type { CuestionarioBorrador } from "@/features/planeador/api/types/cuestionario"
import { useCuestionarioCatalogos } from "@/features/planeador/hooks/use-cuestionario-catalogos"
import { huellaBorrador, NOMBRE_INSTRUMENTO_CUESTIONARIO, toGuardarInput } from "@/features/planeador/lib/cuestionario-validaciones"

/** Con el instrumento Cuestionario en línea y algo distinto de lo cargado. */
export function cuestionarioPorGuardar(values: Actividad, inicial: CuestionarioBorrador | undefined): boolean {
  if (!values.esEvaluativa || values.instrumento !== NOMBRE_INSTRUMENTO_CUESTIONARIO || !values.cuestionario) return false
  return !inicial || huellaBorrador(values.cuestionario) !== huellaBorrador(inicial)
}

/**
 * `PUT .../cuestionario` (reemplazo total): va después del PUT de la actividad, que es quien fija el
 * instrumento. Devuelve el motivo del backend si falló, o `null`.
 */
export function useGuardarCuestionarioActividad() {
  const { mutateAsync } = useGuardarCuestionarioMutation()
  const { predeterminados } = useCuestionarioCatalogos()

  return useCallback(
    async (actividadId: number, values: Actividad): Promise<string | null> => {
      if (!values.cuestionario) return null
      try {
        await mutateAsync(toGuardarInput(actividadId, values.cuestionario, predeterminados))
        return null
      } catch (error) {
        return getErrorMessage(error)
      }
    },
    [mutateAsync, predeterminados],
  )
}
