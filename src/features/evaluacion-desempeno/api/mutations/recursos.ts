import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import type { MutationConfig } from "@/lib/react-query"

import { useMutacion } from "@/features/evaluacion-desempeno/api/mutations/evaluaciones"
import { subirSoportesDesempeno } from "@/features/evaluacion-desempeno/api/mutations/soporte"
import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import { toResultadoResolucion, type ResultadoResolucionRow } from "@/features/evaluacion-desempeno/api/rows"
import type { AjusteValoracion, DecisionRecurso, DecisionSolicitud } from "@/features/evaluacion-desempeno/api/types"

/**
 * Escrituras de Recursos y solicitudes (D.3; contrato §5). Todas cambian el estado, la marca o el evaluador de la
 * evaluación, así que invalidan todo el módulo (listados, ficha, Mi evaluación y cantidades de los ciclos).
 */

export interface ResolverRecursoValores {
  id: number
  decision: DecisionRecurso
  motivacion: string
  /** Solo con «Modifica la evaluación» (D.3.REC.4). */
  ajustes?: AjusteValoracion[]
}

/** Resuelve un recurso (D.3.REC.2 a 4). Con MODIFICA va la valoración ajustada; el back recalcula y conserva la versión anterior. */
export const resolverRecurso = (v: ResolverRecursoValores) =>
  evalCol
    .putRow<ResultadoResolucionRow>(`${BASE_DESEMPENO}/recursos/${v.id}/resolver`, {
      DECISION: v.decision,
      MOTIVACION: v.motivacion.trim(),
      ...(v.decision === "MODIFICA"
        ? {
            AJUSTES: (v.ajustes ?? []).map((a) => ({
              FK_VALORACION: a.valoracionId,
              COMPETENCIAS: a.competencias.map((c) => ({ FK_COMPETENCIA: c.competenciaId, PUNTAJE: c.puntaje, SUSTENTO: c.sustento.trim() })),
            })),
          }
        : {}),
    })
    .then(toResultadoResolucion)

export const useResolverRecurso = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof resolverRecurso> } = {}) =>
  useMutacion(resolverRecurso, desempenoKeys.all, mutationConfig)

export interface ImpedimentoValores {
  evaluacionId: number
  causal: string
  soportes: File[]
}

/**
 * Presenta un impedimento (D.3.SOL.3): sube cada soporte con `POST /soporte` y manda sus ids; marca la evaluación
 * «Con solicitud sobre el evaluador».
 */
export const presentarImpedimento = async (v: ImpedimentoValores) =>
  evalCol.postRow<{ id: number }>(`${BASE_DESEMPENO}/solicitudes`, {
    FK_EVALUACION: v.evaluacionId,
    CAUSAL: v.causal.trim(),
    SOPORTES: await subirSoportesDesempeno(v.soportes),
  })

export const usePresentarImpedimento = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof presentarImpedimento> } = {}) =>
  useMutacion(presentarImpedimento, desempenoKeys.all, mutationConfig)

export interface DecidirSolicitudValores {
  id: number
  decision: DecisionSolicitud
  sustitutoId: number | null
  motivacion: string
}

/**
 * Decide una solicitud sobre el evaluador (D.3.SOL.2): Aceptada cambia el evaluador por el sustituto; las dos quitan la
 * marca si no queda otra solicitud por decidir. Contra la decisión no hay recurso.
 */
export const decidirSolicitud = (v: DecidirSolicitudValores) =>
  evalCol.putRow<{ id: number; evaluador: string | null }>(`${BASE_DESEMPENO}/solicitudes/${v.id}/decidir`, {
    DECISION: v.decision,
    FK_SUSTITUTO: v.decision === "ACEPTADA" ? v.sustitutoId : null,
    MOTIVACION: v.motivacion.trim(),
  })

export const useDecidirSolicitud = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof decidirSolicitud> } = {}) =>
  useMutacion(decidirSolicitud, desempenoKeys.all, mutationConfig)
