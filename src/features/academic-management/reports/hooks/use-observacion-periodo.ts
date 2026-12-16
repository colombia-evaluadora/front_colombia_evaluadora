import * as React from "react"

import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"

import {
  useConfirmarTodasObservacionesMutation,
  useGenerarLoteObservacionMutation,
  useGenerarObservacionPeriodoMutation,
  useGuardarObservacionPeriodoMutation,
} from "@/features/academic-management/reports/api/mutations/use-observacion-periodo"
import type { ObjetivoObservacion } from "@/features/academic-management/reports/api/types/formativo"
import type {
  ObservacionPropuesta,
  PropuestaLote,
} from "@/features/academic-management/reports/api/types/observacion-periodo"

export const MAX_OBSERVACION_PERIODO = 1500

const SIN_OBSERVACIONES = /^No hay observaciones de /

export const claveObjetivo = (o: { matriculaId: number; asignaturaId: number | null }) =>
  `${o.matriculaId}:${o.asignaturaId ?? "transversal"}`

export interface ItemLote {
  objetivo: ObjetivoObservacion
  propuesta: PropuestaLote
}

export interface OmitidaLote {
  objetivo: ObjetivoObservacion
  mensaje: string
}

export type FlujoObservacion =
  | { modo: "individual"; objetivo: ObjetivoObservacion; propuesta: ObservacionPropuesta }
  | { modo: "lote"; items: ItemLote[]; omitidas: OmitidaLote[]; total: number }
  | { modo: "sin-observaciones"; objetivo: ObjetivoObservacion; mensaje: string }

/** `texto` es el editable; la propuesta original viaja aparte para que el back distinga APROBADA de MODIFICADA. */
export function useObservacionPeriodo(periodoId: number) {
  const { notify } = useNotify()
  const [flujo, setFlujo] = React.useState<FlujoObservacion | null>(null)
  const [textos, setTextos] = React.useState<Record<string, string>>({})

  const generar = useGenerarObservacionPeriodoMutation()
  const generarLote = useGenerarLoteObservacionMutation()
  const guardar = useGuardarObservacionPeriodoMutation()
  const confirmarTodas = useConfirmarTodasObservacionesMutation()

  async function generarIndividual(objetivo: ObjetivoObservacion) {
    try {
      const propuesta = await generar.mutateAsync({
        matriculaId: objetivo.matriculaId,
        periodoId,
        asignaturaId: objetivo.asignaturaId,
      })
      setTextos({ [claveObjetivo(objetivo)]: propuesta.texto })
      setFlujo({ modo: "individual", objetivo, propuesta })
    } catch (error) {
      const mensaje = getErrorMessage(error)
      if (SIN_OBSERVACIONES.test(mensaje)) setFlujo({ modo: "sin-observaciones", objetivo, mensaje })
      else notify(mensaje, { variant: "error" })
    }
  }

  async function generarVarios(objetivos: ObjetivoObservacion[]) {
    if (objetivos.length === 0) return
    try {
      const propuestas = await generarLote.mutateAsync({
        periodoId,
        filas: objetivos.map((o) => ({ matriculaId: o.matriculaId, asignaturaId: o.asignaturaId })),
      })
      const porClave = new Map(objetivos.map((o) => [claveObjetivo(o), o]))
      const items: ItemLote[] = []
      const omitidas: OmitidaLote[] = []
      for (const propuesta of propuestas) {
        const objetivo = porClave.get(claveObjetivo(propuesta))
        if (!objetivo) continue
        if (propuesta.resultado === "GENERADA") items.push({ objetivo, propuesta })
        else omitidas.push({ objetivo, mensaje: propuesta.mensaje ?? "" })
      }
      if (objetivos.length === 1 && items.length === 0 && omitidas.length === 1) {
        setFlujo({ modo: "sin-observaciones", objetivo: omitidas[0].objetivo, mensaje: omitidas[0].mensaje })
        return
      }
      setTextos(Object.fromEntries(items.map((i) => [claveObjetivo(i.objetivo), i.propuesta.texto ?? ""])))
      setFlujo({ modo: "lote", items, omitidas, total: objetivos.length })
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    }
  }

  function setTexto(clave: string, texto: string) {
    setTextos((prev) => ({ ...prev, [clave]: texto }))
  }

  async function confirmarIndividual() {
    if (flujo?.modo !== "individual") return
    const { objetivo, propuesta } = flujo
    try {
      await guardar.mutateAsync({
        matriculaId: objetivo.matriculaId,
        periodoId,
        asignaturaId: objetivo.asignaturaId,
        observacion: (textos[claveObjetivo(objetivo)] ?? "").trim(),
        observacionIa: propuesta.texto,
        observacionesOrigen: propuesta.origen,
        borrador: false,
      })
      notify("Observación del período confirmada.")
      setFlujo(null)
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    }
  }

  async function confirmarLote() {
    if (flujo?.modo !== "lote") return
    try {
      const confirmadas = await confirmarTodas.mutateAsync({
        periodoId,
        filas: flujo.items.map(({ objetivo, propuesta }) => ({
          matriculaId: objetivo.matriculaId,
          asignaturaId: objetivo.asignaturaId,
          observacion: (textos[claveObjetivo(objetivo)] ?? "").trim(),
          observacionIa: propuesta.texto,
          observacionesOrigen: propuesta.origen,
        })),
      })
      notify(confirmadas === 1 ? "Se confirmó 1 observación del período." : `Se confirmaron ${confirmadas} observaciones del período.`)
      setFlujo(null)
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    }
  }

  return {
    flujo,
    textos,
    setTexto,
    cerrar: () => setFlujo(null),
    generarIndividual,
    generarLote: generarVarios,
    confirmarIndividual,
    confirmarLote,
    generando: generar.isPending || generarLote.isPending,
    guardando: guardar.isPending || confirmarTodas.isPending,
  }
}
