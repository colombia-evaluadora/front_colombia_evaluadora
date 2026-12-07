import { useEffect, useState } from "react"
import { useSelector } from "@tanstack/react-form"
import { useQueryClient } from "@tanstack/react-query"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import {
  escalaPrecargaQueryOptions,
  toEscalaVariantesConfig,
  useEscalaPrecargaQuery,
  type EscalaPrecarga,
} from "@/features/planeador/api/query/use-escala-precarga-query"
import type { EscalaValoracionTipo, InstrumentoPermitidoVariante } from "@/features/planeador/api/types/actividad"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import { nuevoCriterio, tipoEscalaForzado } from "@/features/planeador/components/forms/form-editar-actividad/bloque-5-evaluacion/lib/escala-criterios"

export interface UseEscalaValoracionResult {
  /** Errores inline; quien frena el guardado es `faltantesEscala`. */
  intentoGuardar: boolean
  cargandoPrecarga: boolean
  precargaDe: (tipo: EscalaValoracionTipo) => EscalaPrecarga | undefined
  permiteNumerica: boolean
  permiteCualitativa: boolean
  nombreTipoEscala: string | null
  restaurando: boolean
  confirmarRestaurar: boolean
  setConfirmarRestaurar: (open: boolean) => void
  restaurar: () => Promise<void>
  sinContexto: boolean
  nombreEscala: string | null
  sinEscala: boolean
}

/**
 * Precarga de la escala (Regla 40), modo permitido, restauración de valores de la institución y flag `sinEscala`.
 * Elegir modo no hace petición: sale de `variantes`; sin ellas se cae a `GET escala-precarga`.
 */
export function useEscalaValoracion({
  form,
  tipoEvaluacion,
  variantes,
  configuracionLista,
  disabled,
}: {
  form: FormActividad
  tipoEvaluacion: string | null
  variantes?: InstrumentoPermitidoVariante[]
  configuracionLista: boolean
  disabled: boolean
}): UseEscalaValoracionResult {
  const intentoGuardar = useSelector(form.store, (state) => state.submissionAttempts) > 0
  const grupoId = useSelector(form.store, (state) => state.values.grupoId)
  const asignaturaId = useSelector(form.store, (state) => state.values.asignaturaId)
  const unidadId = useSelector(form.store, (state) => state.values.unidad.id) || undefined
  const actividadId = useSelector(form.store, (state) => state.values.id) || undefined
  const precargaParams = { grupoId, asignaturaId, unidadId, actividadId }

  const config = toEscalaVariantesConfig(variantes)
  // Respaldo: solo si la configuración no trae `precarga`. Mientras carga no se crean
  // criterios: nacerían sin los valores de la institución.
  const respaldo = useEscalaPrecargaQuery(
    precargaParams,
    !disabled && configuracionLista && config?.precargas === undefined,
  )
  const cargandoPrecarga = respaldo.isLoading
  function precargaDe(tipo: EscalaValoracionTipo): EscalaPrecarga | undefined {
    return config?.precargas ? config.precargas[tipo] : respaldo.data
  }

  // Con `variantes` se ofrecen solo las que llegaron; sin ellas, CUANTITATIVA solo admite
  // Numérica, CUALITATIVA solo Cualitativa y mixto o sin dato, ambas.
  const permiteNumerica = config ? config.permitidas.includes("Numérica") : tipoEvaluacion !== "CUALITATIVA"
  const permiteCualitativa = config ? config.permitidas.includes("Cualitativa") : tipoEvaluacion !== "CUANTITATIVA"
  const nombreTipoEscala = variantes?.length === 1 ? variantes[0]!.nombre : null

  // Si el modo elegido dejó de estar permitido se corrige al único admitido (los
  // criterios se rehacen conservando el nombre: rango y niveles no se traducen).
  const escalaTipoActual = useSelector(form.store, (state) => state.values.escalaValoracion.tipo)
  const precargasConfig = config?.precargas
  useEffect(() => {
    const forzado = tipoEscalaForzado(escalaTipoActual, permiteNumerica, permiteCualitativa)
    if (forzado) {
      const precarga = precargasConfig ? precargasConfig[forzado] : respaldo.data
      form.setFieldValue("escalaValoracion", (prev) => ({
        ...prev,
        tipo: forzado,
        criterios: prev.criterios.map((c) => ({ ...nuevoCriterio(forzado, precarga), id: c.id, nombre: c.nombre })),
      }))
    }
  }, [escalaTipoActual, permiteNumerica, permiteCualitativa, form, precargasConfig, respaldo.data])

  // "Restaurar valores de la institución": relee la escala aplicable (`GET escala-precarga`)
  // y rehace cada criterio conservando nombre e interpretación. Guardar nunca modifica la
  // escala institucional.
  const queryClient = useQueryClient()
  const { notify } = useNotify()
  const [restaurando, setRestaurando] = useState(false)
  const [confirmarRestaurar, setConfirmarRestaurar] = useState(false)
  const [origenRestaurado, setOrigenRestaurado] = useState<string | null>(null)
  const sinContexto = !(grupoId && asignaturaId) && !unidadId && !actividadId
  async function restaurar() {
    setRestaurando(true)
    try {
      const precarga = await queryClient.fetchQuery({ ...escalaPrecargaQueryOptions(precargaParams), staleTime: 0 })
      setOrigenRestaurado(precarga.escala)
      form.setFieldValue("escalaValoracion", (prev) => ({
        ...prev,
        criterios: prev.criterios.map((c) => ({
          ...nuevoCriterio(prev.tipo, precarga),
          id: c.id,
          nombre: c.nombre,
          interpretacion: c.interpretacion,
        })),
      }))
      setConfirmarRestaurar(false)
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    } finally {
      setRestaurando(false)
    }
  }
  const nombreEscala = origenRestaurado ?? respaldo.data?.escala ?? null

  // Sin escala aplicable (o sin niveles activos) no se precarga nada: se avisa y el flag
  // `sinEscala` (solo front, no viaja) hace que `faltantesEscala` frene el guardado. Un
  // error del respaldo (p. ej. 400 sin contexto) cuenta igual: no hay de dónde precargar.
  const precargaTipoActual = precargaDe(escalaTipoActual)
  const sinEscala =
    !disabled &&
    configuracionLista &&
    !cargandoPrecarga &&
    ((precargaTipoActual?.sinEscala ?? false) || (config?.precargas === undefined && respaldo.isError))
  const sinEscalaGuardado = useSelector(form.store, (state) => state.values.escalaValoracion.sinEscala ?? false)
  useEffect(() => {
    if (sinEscala !== sinEscalaGuardado) {
      form.setFieldValue("escalaValoracion", (prev) => ({ ...prev, sinEscala }), { dontUpdateMeta: true })
    }
  }, [sinEscala, sinEscalaGuardado, form])

  return {
    intentoGuardar,
    cargandoPrecarga,
    precargaDe,
    permiteNumerica,
    permiteCualitativa,
    nombreTipoEscala,
    restaurando,
    confirmarRestaurar,
    setConfirmarRestaurar,
    restaurar,
    sinContexto,
    nombreEscala,
    sinEscala,
  }
}
