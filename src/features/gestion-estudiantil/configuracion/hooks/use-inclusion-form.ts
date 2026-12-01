import { useCallback, useMemo, useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { toDigitsOnly } from "@/lib/text-input"

import { enfocarPrimerError } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import type { PlazosInclusion } from "@/features/gestion-estudiantil/configuracion/api/inclusion-types"
import { hayCambios } from "@/features/gestion-estudiantil/configuracion/utils/cambios"
import {
  plazosDeValores,
  validarInclusion,
  valoresInclusion,
  type CampoInclusion,
  type ValoresInclusion,
} from "@/features/gestion-estudiantil/configuracion/utils/inclusion"

interface Opciones {
  plazos: PlazosInclusion
  /** Envía los cuatro plazos; el hook solo valida, avisa y expone el error del back tal cual (22023, 42501). */
  guardar: (p: PlazosInclusion, callbacks: { onSuccess: () => void; onError: (e: unknown) => void }) => void
  pendiente: boolean
  mensajeExito: string
}

/** Estado, validación y envío de G.10.INC.1 / G.10.INC.2 (mismos cuatro campos). */
export function useInclusionForm({ plazos, guardar, pendiente, mensajeExito }: Opciones) {
  const { notify } = useNotify()
  const inicial = useMemo(() => valoresInclusion(plazos), [plazos])
  const [valores, setValores] = useState<ValoresInclusion>(inicial)
  const [intento, setIntento] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const errores = useMemo(() => validarInclusion(valores), [valores])

  const cambiar = useCallback((campo: CampoInclusion, v: string) => setValores((x) => ({ ...x, [campo]: toDigitsOnly(v, 3) })), [])
  const cancelar = useCallback(() => {
    setValores(inicial)
    setIntento(false)
    setError(null)
  }, [inicial])

  const enviar = useCallback(() => {
    setIntento(true)
    setError(null)
    if (Object.keys(errores).length) {
      enfocarPrimerError()
      return
    }
    guardar(plazosDeValores(valores), {
      onSuccess: () => notify(mensajeExito, { variant: "success" }),
      onError: setError,
    })
  }, [errores, guardar, valores, notify, mensajeExito])

  return {
    valores,
    errores: intento ? errores : {},
    error,
    pendiente,
    cambios: hayCambios(valores, inicial),
    cambiar,
    cancelar,
    guardar: enviar,
  }
}
