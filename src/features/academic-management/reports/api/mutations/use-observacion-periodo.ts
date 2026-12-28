import { useMutation, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { evalCol } from "@/lib/eval-col-client"
import type { MutationConfig } from "@/lib/react-query"

import { informesKeys } from "@/features/academic-management/reports/api/query-keys"
import type {
  FilaObservacion,
  ObservacionPropuesta,
  PropuestaLote,
  ResultadoLote,
} from "@/features/academic-management/reports/api/types/observacion-periodo"

interface GenerarRow {
  observacion_ia: string | null
  observaciones_origen: number | null
  payload: ObservacionPropuesta["payload"]
}

interface GenerarLoteRow {
  fk_tmatricula: number
  fk_tasignatura: number | null
  resultado: ResultadoLote
  observacion_ia: string | null
  observaciones_origen: number | null
  mensaje: string | null
}

export interface GenerarObservacionPeriodoInput {
  matriculaId: number
  periodoId: number
  /** `null` = dimensión transversal. */
  asignaturaId: number | null
}

/** Regla 92: la propuesta la redacta la IA (`ai-control-service`, sin guardar). `null` si no responde. */
async function redactarConIa(matriculaId: number, periodoId: number, asignaturaId: number | null): Promise<string | null> {
  try {
    const data = await api.post<{ observacion: string }>("/ai/observaciones/periodo", {
      FK_TMATRICULA: matriculaId,
      FK_TPERIODO_EVALUACION: periodoId,
      ...(asignaturaId != null && { FK_TASIGNATURA: asignaturaId }),
      SOLO_PROPUESTA: true,
    })
    return data?.observacion || null
  } catch {
    return null
  }
}

async function generarObservacionPeriodo(input: GenerarObservacionPeriodoInput): Promise<ObservacionPropuesta> {
  const [row] = await evalCol.postRows<GenerarRow>("/informes/observacion/generar", {
    FK_TMATRICULA: input.matriculaId,
    FK_TPERIODO_EVALUACION: input.periodoId,
    FK_TASIGNATURA: input.asignaturaId,
  })
  const ia = await redactarConIa(input.matriculaId, input.periodoId, input.asignaturaId)
  return {
    texto: ia ?? row?.observacion_ia ?? "",
    origen: Number(row?.observaciones_origen ?? 0),
    payload: row?.payload ?? null,
    deIa: ia != null,
  }
}

export interface GenerarLoteInput {
  periodoId: number
  filas: { matriculaId: number; asignaturaId: number | null }[]
}

async function generarLote(input: GenerarLoteInput): Promise<PropuestaLote[]> {
  const rows = await evalCol.postRows<GenerarLoteRow>("/informes/observacion/generar-lote", {
    FK_TPERIODO_EVALUACION: input.periodoId,
    FILAS: input.filas.map((f) => ({ fkTmatricula: f.matriculaId, fkTasignatura: f.asignaturaId })),
  })
  const propuestas: PropuestaLote[] = rows.map((row) => ({
    matriculaId: row.fk_tmatricula,
    asignaturaId: row.fk_tasignatura,
    resultado: row.resultado,
    texto: row.observacion_ia,
    origen: row.observaciones_origen == null ? null : Number(row.observaciones_origen),
    mensaje: row.mensaje,
    deIa: false,
  }))
  // De a cuatro: un lote admite 500 filas y cada propuesta es una llamada al modelo.
  const pendientes = propuestas.filter((p) => p.resultado === "GENERADA")
  for (let i = 0; i < pendientes.length; i += 4) {
    await Promise.all(
      pendientes.slice(i, i + 4).map(async (p) => {
        const ia = await redactarConIa(p.matriculaId, input.periodoId, p.asignaturaId)
        if (ia != null) Object.assign(p, { texto: ia, deIa: true })
      }),
    )
  }
  return propuestas
}

export interface GuardarObservacionPeriodoInput {
  matriculaId: number
  periodoId: number
  asignaturaId: number | null
  observacion: string
  observacionIa?: string | null
  observacionesOrigen?: number | null
  /** `true` deja el texto como borrador; confirmar manda `false` (ES_BORRADOR = 'N'). */
  borrador?: boolean
}

async function guardarObservacionPeriodo(input: GuardarObservacionPeriodoInput): Promise<void> {
  await evalCol.postWriteRows("/informes/observacion/guardar", {
    FK_TMATRICULA: input.matriculaId,
    FK_TPERIODO_EVALUACION: input.periodoId,
    FK_TASIGNATURA: input.asignaturaId,
    OBSERVACION: input.observacion,
    OBSERVACION_IA: input.observacionIa ?? null,
    OBSERVACIONES_ORIGEN: input.observacionesOrigen ?? null,
    ES_BORRADOR: input.borrador ? "S" : "N",
  })
}

export interface ConfirmarTodasInput {
  periodoId: number
  filas: FilaObservacion[]
}

async function confirmarTodas(input: ConfirmarTodasInput): Promise<number> {
  const rows = await evalCol.postWriteRows<{ fk_tmatricula: number }>("/informes/observacion/confirmar-todas", {
    FK_TPERIODO_EVALUACION: input.periodoId,
    FILAS: input.filas.map((f) => ({
      fkTmatricula: f.matriculaId,
      fkTasignatura: f.asignaturaId,
      observacion: f.observacion,
      observacionIa: f.observacionIa ?? null,
      observacionesOrigen: f.observacionesOrigen ?? null,
    })),
  })
  return rows.length
}

export interface EliminarObservacionPeriodoInput {
  matriculaId: number
  periodoId: number
  asignaturaId: number | null
}

async function eliminarObservacionPeriodo(input: EliminarObservacionPeriodoInput): Promise<void> {
  await evalCol.postWriteRows("/informes/observacion/eliminar", {
    FK_TMATRICULA: input.matriculaId,
    FK_TPERIODO_EVALUACION: input.periodoId,
    FK_TASIGNATURA: input.asignaturaId,
  })
}

/** `generar` y `generar-lote` no guardan nada: el usuario revisa y confirma. */
export function useGenerarObservacionPeriodoMutation({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof generarObservacionPeriodo> } = {}) {
  return useMutation({ mutationFn: generarObservacionPeriodo, ...mutationConfig })
}

export function useGenerarLoteObservacionMutation({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof generarLote> } = {}) {
  return useMutation({ mutationFn: generarLote, ...mutationConfig })
}

function useInvalidarFormativo() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: informesKeys.formativo() })
    void queryClient.invalidateQueries({ queryKey: informesKeys.observacion() })
  }
}

export function useGuardarObservacionPeriodoMutation({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof guardarObservacionPeriodo> } = {}) {
  const invalidar = useInvalidarFormativo()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: guardarObservacionPeriodo,
    onSuccess: (result, variables, ...rest) => {
      invalidar()
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}

export function useConfirmarTodasObservacionesMutation({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof confirmarTodas> } = {}) {
  const invalidar = useInvalidarFormativo()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: confirmarTodas,
    onSuccess: (result, variables, ...rest) => {
      invalidar()
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}

export function useEliminarObservacionPeriodoMutation({
  mutationConfig,
}: { mutationConfig?: MutationConfig<typeof eliminarObservacionPeriodo> } = {}) {
  const invalidar = useInvalidarFormativo()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: eliminarObservacionPeriodo,
    onSuccess: (result, variables, ...rest) => {
      invalidar()
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}
