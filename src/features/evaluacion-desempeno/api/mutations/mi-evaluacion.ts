import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import type { MutationConfig } from "@/lib/react-query"

import { useMutacion } from "@/features/evaluacion-desempeno/api/mutations/evaluaciones"
import { subirSoportesDesempeno } from "@/features/evaluacion-desempeno/api/mutations/soporte"
import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import type { TipoRecurso } from "@/features/evaluacion-desempeno/api/types"

/**
 * Escrituras de Mi evaluación (D.6; contrato §7). Las que cambian el estado de la evaluación (recurso) o su marca
 * (solicitud sobre el evaluador) invalidan todo el módulo: también cambian los listados y las cantidades de los ciclos.
 */
const MI = `${BASE_DESEMPENO}/mi-evaluacion`

/** Prende o apaga la autorización de la notificación electrónica (D.6.MIE.1). */
export const autorizarNotificacionElectronica = (autoriza: boolean) =>
  evalCol.putRow<{ autoriza: "S" | "N"; autorizada_el: string | null }>(`${MI}/notificacion-electronica`, { AUTORIZA: autoriza ? "S" : "N" })

export const useAutorizarNotificacionElectronica = ({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof autorizarNotificacionElectronica> } = {}) =>
  useMutacion(autorizarNotificacionElectronica, desempenoKeys.evaluaciones.all, mutationConfig)

export interface RecursoValores {
  tipo: TipoRecurso | ""
  motivos: string
  soportes: File[]
}

/**
 * Presenta un recurso (D.6.MIE.3): sube cada soporte con `POST /soporte` y manda sus ids; la evaluación pasa a En
 * recurso. Devuelve el texto del plazo.
 */
export const presentarRecurso = async (v: RecursoValores) =>
  evalCol.postRow<{ id: number; plazo: string; resolver_hasta: string }>(`${MI}/recursos`, {
    TIPO: v.tipo,
    MOTIVOS: v.motivos.trim(),
    SOPORTES: await subirSoportesDesempeno(v.soportes),
  })

export const usePresentarRecurso = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof presentarRecurso> } = {}) =>
  useMutacion(presentarRecurso, desempenoKeys.all, mutationConfig)

export interface RecusacionValores {
  causal: string
  soportes: File[]
}

/** Presenta la solicitud sobre el evaluador (recusación, D.6.MIE.4): marca «Con solicitud sobre el evaluador». */
export const presentarRecusacion = async (v: RecusacionValores) =>
  evalCol.postRow<{ id: number }>(`${MI}/recusacion`, { CAUSAL: v.causal.trim(), SOPORTES: await subirSoportesDesempeno(v.soportes) })

export const usePresentarRecusacion = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof presentarRecusacion> } = {}) =>
  useMutacion(presentarRecusacion, desempenoKeys.all, mutationConfig)

/** Pide la evaluación cuando venció la etapa de valoración sin hacerse (D.6.MIE.5): avisa al evaluador y al superior. */
export const solicitarEvaluacion = () => evalCol.postRow<{ avisados: string[] }>(`${MI}/solicitar-evaluacion`, {})

export const useSolicitarEvaluacion = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof solicitarEvaluacion> } = {}) =>
  useMutacion(solicitarEvaluacion, desempenoKeys.evaluaciones.all, mutationConfig)

/**
 * Abre la notificación electrónica pendiente (el enlace del correo lleva a Mi evaluación): si hay una dentro del
 * plazo, la evaluación queda Notificada hoy. Idempotente: sin pendiente responde `abierta: "N"`.
 */
export const abrirNotificacionElectronica = () =>
  evalCol.postRow<{ abierta: "S" | "N"; notificada_el: string | null }>(`${MI}/notificacion-electronica/abrir`, {})
