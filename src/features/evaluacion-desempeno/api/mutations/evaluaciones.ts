import { useMutation, useQueryClient, type QueryKey, type UseMutationOptions } from "@tanstack/react-query"

import { evalCol } from "@/features/evaluacion-desempeno/api/cliente"
import type { MutationConfig } from "@/lib/react-query"

import { desempenoKeys } from "@/features/evaluacion-desempeno/api/query-keys"
import { subirSoportesDesempeno } from "@/features/evaluacion-desempeno/api/mutations/soporte"
import { BASE_DESEMPENO } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"

/**
 * Hook de una mutación de Evaluaciones. Las de la ficha invalidan `evaluaciones.all` (cambian los pendientes y la etapa
 * del listado y del resumen); anular y reasignar invalidan todo el módulo, porque también cambian las cantidades de
 * los ciclos (CLAUDE.md §7).
 */
export function useMutacion<TData, TVars>(
  fn: (v: TVars) => Promise<TData>,
  queryKey: QueryKey,
  mutationConfig?: UseMutationOptions<TData, Error, TVars>,
) {
  const queryClient = useQueryClient()
  const { onSuccess, ...rest } = mutationConfig ?? {}
  return useMutation({
    mutationFn: fn,
    ...rest,
    onSuccess: (...args) => {
      void queryClient.invalidateQueries({ queryKey })
      onSuccess?.(...args)
    },
  })
}

const EVAL = `${BASE_DESEMPENO}/evaluaciones`

// --- Listado (D.2.LIS) ----------------------------------------------------------------------------------------

/** Anula la evaluación con motivo (D.2.LIS.4): el evaluador antes de notificar; el superior jerárquico después. */
export const anularEvaluacion = (v: { id: number; motivo: string }) => evalCol.putRow<{ id: number }>(`${EVAL}/${v.id}/anular`, { MOTIVO: v.motivo.trim() })

export const useAnularEvaluacion = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof anularEvaluacion> } = {}) =>
  useMutacion(anularEvaluacion, desempenoKeys.all, mutationConfig)

/**
 * Anula una evaluación En firme por decisión de autoridad (D.2.LIS.6, Regla 25). Sube cada soporte con `POST /soporte`
 * y manda sus ids (patrón de dos pasos: query-service no admite varios archivos en un campo).
 */
export const anularPorAutoridad = async (v: { id: number; motivo: string; soportes: File[] }) =>
  evalCol.putRow<{ id: number }>(`${EVAL}/${v.id}/anular-autoridad`, {
    MOTIVO: v.motivo.trim(),
    SOPORTES: await subirSoportesDesempeno(v.soportes),
  })

export const useAnularPorAutoridad = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof anularPorAutoridad> } = {}) =>
  useMutacion(anularPorAutoridad, desempenoKeys.all, mutationConfig)

/** Reasigna al evaluador (D.2.FIC.9): solo la entidad territorial; el anterior pierde el acceso. */
export const reasignarEvaluador = (v: { id: number; evaluadorId: number; motivo: string }) =>
  evalCol.putRow<{ id: number }>(`${EVAL}/${v.id}/reasignar`, { FK_EVALUADOR: v.evaluadorId, MOTIVO: v.motivo.trim() })

export const useReasignarEvaluador = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof reasignarEvaluador> } = {}) =>
  useMutacion(reasignarEvaluador, desempenoKeys.all, mutationConfig)

/** Recordar compromisos (D.2.LIS.1): avisa a quienes tienen compromisos por concertar. Vacío = las del listado filtrado. */
export const recordarCompromisos = (v: { evaluaciones: number[] }) =>
  evalCol.postRow<{ avisados: number }>(`${EVAL}/recordar-compromisos`, { EVALUACIONES: v.evaluaciones })

export const useRecordarCompromisos = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof recordarCompromisos> } = {}) =>
  useMutacion(recordarCompromisos, desempenoKeys.evaluaciones.all, mutationConfig)

// --- Compromisos (D.2.FIC.10 y 11) ----------------------------------------------------------------------------

export interface ProponerCompromisoValores {
  competenciaId: number
  compromiso: string
  evidenciaEsperada: string
  fechaRevision: string
}

export const proponerCompromiso = (v: { evaluacionId: number; valores: ProponerCompromisoValores }) =>
  evalCol.postRow<{ id: number }>(`${EVAL}/${v.evaluacionId}/compromisos`, {
    FK_COMPETENCIA: v.valores.competenciaId,
    COMPROMISO: v.valores.compromiso.trim(),
    EVIDENCIA_ESPERADA: v.valores.evidenciaEsperada.trim(),
    FECHA_REVISION: v.valores.fechaRevision || null,
  })

export const useProponerCompromiso = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof proponerCompromiso> } = {}) =>
  useMutacion(proponerCompromiso, desempenoKeys.evaluaciones.all, mutationConfig)

/** Quien propuso un compromiso Devuelto lo ajusta y lo vuelve a proponer (informe, Sección 4.2). */
export const reproponerCompromiso = (v: { id: number; valores: ProponerCompromisoValores }) =>
  evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/compromisos/${v.id}`, {
    FK_COMPETENCIA: v.valores.competenciaId,
    COMPROMISO: v.valores.compromiso.trim(),
    EVIDENCIA_ESPERADA: v.valores.evidenciaEsperada.trim(),
    FECHA_REVISION: v.valores.fechaRevision || null,
  })

export const useReproponerCompromiso = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof reproponerCompromiso> } = {}) =>
  useMutacion(reproponerCompromiso, desempenoKeys.evaluaciones.all, mutationConfig)

/** Aceptar o devolver con observaciones (D.2.FIC.11 y 11a): la parte que no propuso el compromiso. */
export const decidirCompromiso = (v: { id: number; decision: "ACEPTAR" | "DEVOLVER"; observaciones: string }) =>
  evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/compromisos/${v.id}/decision`, {
    DECISION: v.decision,
    OBSERVACIONES: v.decision === "DEVOLVER" ? v.observaciones.trim() : null,
  })

export const useDecidirCompromiso = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof decidirCompromiso> } = {}) =>
  useMutacion(decidirCompromiso, desempenoKeys.evaluaciones.all, mutationConfig)

// --- Evidencias (D.2.FIC.12 y 13) -----------------------------------------------------------------------------

export interface AportarEvidenciaValores {
  tipo: string
  fecha: string
  competencias: number[]
  descripcion: string
  archivos: File[]
}

/** Aportar evidencia (D.2.FIC.12 y 12a): sube cada archivo con `POST /soporte` (hasta 5 de 10 MB) y manda sus ids. */
export const aportarEvidencia = async (v: { evaluacionId: number; valores: AportarEvidenciaValores }) =>
  evalCol.postRow<{ id: number }>(`${EVAL}/${v.evaluacionId}/evidencias`, {
    TIPO: v.valores.tipo,
    FECHA: v.valores.fecha,
    COMPETENCIAS: v.valores.competencias,
    DESCRIPCION: v.valores.descripcion.trim(),
    ARCHIVOS: await subirSoportesDesempeno(v.valores.archivos),
  })

export const useAportarEvidencia = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof aportarEvidencia> } = {}) =>
  useMutacion(aportarEvidencia, desempenoKeys.evaluaciones.all, mutationConfig)

/** Retira la evidencia (D.2.FIC.13): no se elimina, deja de mostrarse y queda en la Bitácora. */
export const retirarEvidencia = (id: number) => evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/evidencias/${id}/retirar`)

export const useRetirarEvidencia = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof retirarEvidencia> } = {}) =>
  useMutacion(retirarEvidencia, desempenoKeys.evaluaciones.all, mutationConfig)

// --- Seguimientos (D.2.FIC.14 y 14a; D.6.MIE.12) --------------------------------------------------------------

/** El evaluador registra el seguimiento de una etapa (D.2.FIC.14). No se modifica (Regla 16). */
export const registrarSeguimiento = (v: { evaluacionId: number; etapaId: number; fecha: string; observaciones: string; acuerdos: string }) =>
  evalCol.postRow<{ id: number }>(`${EVAL}/${v.evaluacionId}/seguimientos`, {
    FK_ETAPA: v.etapaId,
    FECHA: v.fecha,
    OBSERVACIONES: v.observaciones.trim(),
    ACUERDOS: v.acuerdos.trim() || null,
  })

export const useRegistrarSeguimiento = ({ mutationConfig }: { mutationConfig?: MutationConfig<typeof registrarSeguimiento> } = {}) =>
  useMutacion(registrarSeguimiento, desempenoKeys.evaluaciones.all, mutationConfig)

/** El apoyo del evaluador registra sus observaciones en el seguimiento (D.2.FIC.14a); el evaluado las ve. */
export const observarSeguimientoApoyo = (v: { id: number; fecha: string; observaciones: string }) =>
  evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/seguimientos/${v.id}/observaciones-apoyo`, {
    FECHA: v.fecha,
    OBSERVACIONES: v.observaciones.trim(),
  })

export const useObservarSeguimientoApoyo = ({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof observarSeguimientoApoyo> } = {}) =>
  useMutacion(observarSeguimientoApoyo, desempenoKeys.evaluaciones.all, mutationConfig)

/** El evaluado escribe sus observaciones hasta el cierre de la etapa (D.6.MIE.12; la pantalla es de la fase 4). */
export const observarSeguimientoEvaluado = (v: { id: number; observaciones: string }) =>
  evalCol.putRow<{ id: number }>(`${BASE_DESEMPENO}/seguimientos/${v.id}/observaciones-evaluado`, { OBSERVACIONES: v.observaciones.trim() })

export const useObservarSeguimientoEvaluado = ({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof observarSeguimientoEvaluado> } = {}) =>
  useMutacion(observarSeguimientoEvaluado, desempenoKeys.evaluaciones.all, mutationConfig)
