import { useCallback, useMemo, useState } from "react"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"

import { enfocarPrimerError } from "@/features/gestion-estudiantil/commons/utils/validaciones"
import { useGuardarCausasReservadas } from "@/features/gestion-estudiantil/configuracion/api/mutations/riesgo-servicio"
import type { CausasReservadas } from "@/features/gestion-estudiantil/configuracion/api/types"
import { hayCambios } from "@/features/gestion-estudiantil/configuracion/utils/cambios"
import { causasConFijas, causasParaBackend } from "@/features/gestion-estudiantil/configuracion/utils/riesgo"
import { useGuardarParametros } from "@/features/gestion-estudiantil/prevencion/api/mutations/parametros"
import type { ParametrosRiesgo } from "@/features/gestion-estudiantil/prevencion/api/types"
import {
  esErrorCaidaRa,
  hayErroresParametros,
  parametrosParaBackend,
  validarParametros,
  valoresIniciales,
  type CampoParametro,
  type ValoresParametros,
} from "@/features/gestion-estudiantil/prevencion/utils/parametros"

interface Opciones {
  parametros: ParametrosRiesgo
  causas: CausasReservadas
  establecimiento: number
}

/** Estado, validación y envío de G.10.RIE.1: parámetros (PUT /parametros) y causas reservadas (su propio PUT). */
export function useParametrosRiesgoForm({ parametros, causas, establecimiento }: Opciones) {
  const { notify } = useNotify()
  const inicial = useMemo(() => valoresIniciales(parametros), [parametros])
  const causasIniciales = useMemo(() => causas.causas.filter((c) => c.reservada).map((c) => c.valor), [causas])
  const [valores, setValores] = useState<ValoresParametros>(inicial)
  const [reservadas, setReservadas] = useState<string[]>(causasIniciales)
  const [intento, setIntento] = useState(false)
  const [error, setError] = useState<unknown>(null)
  // Rechazo del servidor sobre la Caída del RA, con el valor rechazado: va en su campo hasta que se cambie.
  const [rechazoCaida, setRechazoCaida] = useState<{ valor: string; mensaje: string } | null>(null)
  const guardarParametros = useGuardarParametros()
  const guardarCausas = useGuardarCausasReservadas()

  const erroresBase = useMemo(() => validarParametros(valores), [valores])
  const errores = useMemo(() => {
    const e: Partial<Record<CampoParametro | "avisoSm", string>> = { ...erroresBase }
    if (!valores.avisoSm) e.avisoSm = "El aviso en salud mental es obligatorio."
    return e
  }, [erroresBase, valores.avisoSm])
  const errorCaida = rechazoCaida?.valor === valores.caidaRa ? rechazoCaida.mensaje : undefined

  const cambiar = useCallback((campo: CampoParametro, valor: string) => setValores((v) => ({ ...v, [campo]: valor })), [])
  const cambiarAviso = useCallback((avisoSm: string) => setValores((v) => ({ ...v, avisoSm })), [])
  const marcarCondicion = useCallback(
    (codigo: string, marcada: boolean) =>
      setValores((v) => ({
        ...v,
        condiciones: marcada ? [...v.condiciones, codigo] : v.condiciones.filter((c) => c !== codigo),
      })),
    [],
  )
  // Las cuatro fijas no se pueden quitar: vuelven a entrar aunque el selector las suelte.
  const cambiarCausas = useCallback((siguientes: string[]) => setReservadas(causasConFijas(siguientes, causas.fijas)), [causas.fijas])

  const cancelar = useCallback(() => {
    setValores(inicial)
    setReservadas(causasIniciales)
    setIntento(false)
    setError(null)
    setRechazoCaida(null)
  }, [inicial, causasIniciales])

  const guardar = useCallback(async () => {
    setIntento(true)
    setError(null)
    if (hayErroresParametros(errores)) {
      enfocarPrimerError()
      return
    }
    const causasCambiaron = [...reservadas].sort().join() !== [...causasIniciales].sort().join()
    // Con `mutateAsync`: guardar los parámetros remonta el formulario y los callbacks de `mutate` se perderían.
    try {
      await guardarParametros.mutateAsync(parametrosParaBackend(establecimiento, valores))
    } catch (e) {
      const mensaje = getErrorMessage(e)
      if (!esErrorCaidaRa(mensaje)) return setError(e)
      setRechazoCaida({ valor: valores.caidaRa, mensaje })
      enfocarPrimerError()
      return
    }
    if (causasCambiaron) {
      try {
        await guardarCausas.mutateAsync({ establecimiento, causas: causasParaBackend(reservadas, causas.fijas) })
      } catch (e) {
        notify(getErrorMessage(e), { variant: "error" })
        return
      }
    }
    notify("Parámetros de riesgo guardados.", { variant: "success" })
  }, [errores, reservadas, causasIniciales, guardarParametros, guardarCausas, establecimiento, valores, causas.fijas, notify])

  return {
    valores,
    reservadas,
    errores: intento ? (errorCaida ? { ...errores, caidaRa: errorCaida } : errores) : {},
    error,
    pendiente: guardarParametros.isPending || guardarCausas.isPending,
    cambios: hayCambios({ valores, reservadas }, { valores: inicial, reservadas: causasIniciales }),
    cambiar,
    cambiarAviso,
    marcarCondicion,
    cambiarCausas,
    cancelar,
    guardar,
  }
}
