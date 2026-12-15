import { useMutation, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api-client"
import { subirArchivoActividad } from "@/features/planeador/api/mutations/subir-archivo-actividad"
import type { MutationConfig } from "@/lib/react-query"
import { unwrapRow, type RowsEnvelope } from "@/lib/response-envelope"
import {
  invalidarCuestionario,
  invalidarRevisionCuestionario,
} from "@/features/planeador/api/mutations/invalidar-cuestionario"
import type {
  CalificarIntentoInput,
  CuestionarioPregunta,
  GuardarAdaptacionCuestionarioInput,
  GuardarCuestionarioInput,
  PublicarCuestionarioInput,
  ResultadoCalificacion,
  ResultadoPublicacion,
  ValoracionAlternativaInput,
} from "@/features/planeador/api/types/cuestionario"

const base = (actividadId: number) => `/eval-col/planeador/actividades/${actividadId}/cuestionario`

function toPreguntasBody(preguntas: CuestionarioPregunta[]) {
  return preguntas.map((p) => ({
    tipo: p.tipo,
    enunciado: p.enunciado.trim(),
    puntaje_max: p.puntajeMax,
    opciones: p.opciones.map((o) => ({ texto: o.texto.trim(), es_correcta: o.esCorrecta })),
  }))
}

/** `PUT .../cuestionario`: crea o reemplaza (sin intentos) y deja la actividad con el instrumento CUESTIONARIO_EN_LINEA. */
async function guardarCuestionario(input: GuardarCuestionarioInput): Promise<number> {
  const respuesta = await api.put<RowsEnvelope<{ fn_cuestionario_guardar: number }> | { fn_cuestionario_guardar: number }>(
    `${base(input.actividadId)}`,
    {
      TITULO: input.titulo.trim(),
      INSTRUCCIONES: input.instrucciones.trim(),
      APERTURA: input.apertura,
      CIERRE: input.cierre,
      DURACION_MIN: input.duracionMin,
      INTENTOS_PERMITIDOS: input.intentosPermitidos,
      ORDEN: input.orden,
      RETROALIMENTACION: input.retroalimentacion,
      PREGUNTAS: toPreguntasBody(input.preguntas),
    },
  )
  return Number(unwrapRow(respuesta).fn_cuestionario_guardar)
}

/** `POST .../cuestionario/habilitar`. */
async function habilitarCuestionario(actividadId: number): Promise<void> {
  await api.post(`${base(actividadId)}/habilitar`, {})
}

/** `POST .../cuestionario/retirar`: vuelve a BORRADOR si nadie ha presentado. */
async function retirarCuestionario(actividadId: number): Promise<void> {
  await api.post(`${base(actividadId)}/retirar`, {})
}

/** `PUT .../cuestionario/estudiantes/:ESTUDIANTE/adaptacion`. */
async function guardarAdaptacion(input: GuardarAdaptacionCuestionarioInput): Promise<number> {
  const respuesta = await api.put<
    RowsEnvelope<{ fn_cuestionario_adaptacion_guardar: number }> | { fn_cuestionario_adaptacion_guardar: number }
  >(`${base(input.actividadId)}/estudiantes/${input.pkTactividadEstudiante}/adaptacion`, {
    TIPOS: input.tipos,
    TIEMPO_ADICIONAL_MIN: input.tiempoAdicionalMin,
    APERTURA: input.apertura,
    CIERRE: input.cierre,
    INSTRUCCIONES: input.instrucciones,
    PREGUNTAS: toPreguntasBody(input.preguntas),
  })
  return Number(unwrapRow(respuesta).fn_cuestionario_adaptacion_guardar)
}

interface QuitarAdaptacionInput {
  actividadId: number
  pkTactividadEstudiante: number
}

/** `PATCH .../estudiantes/:ESTUDIANTE/adaptacion/eliminar`. */
async function quitarAdaptacion(input: QuitarAdaptacionInput): Promise<void> {
  await api.patch(`${base(input.actividadId)}/estudiantes/${input.pkTactividadEstudiante}/adaptacion/eliminar`)
}

/** `PUT /planeador/cuestionario/intentos/:ID/calificacion`: solo respuestas abiertas y de archivo, de 0 al máximo. */
async function calificarIntento(input: CalificarIntentoInput): Promise<ResultadoCalificacion> {
  const respuesta = await api.put<
    RowsEnvelope<{ calificacion: ResultadoCalificacion }> | { calificacion: ResultadoCalificacion }
  >(`/eval-col/planeador/cuestionario/intentos/${input.pkIntento}/calificacion`, {
    CALIFICACIONES: input.calificaciones.map((c) => ({
      pregunta: c.pregunta,
      puntos: c.puntos,
      comentario: c.comentario?.trim() || undefined,
    })),
  })
  return unwrapRow(respuesta).calificacion
}

/** `POST .../cuestionario/publicar`: lo que requiere aprobación vuelve `PENDIENTE_APROBACION`. */
async function publicarCuestionario(input: PublicarCuestionarioInput): Promise<ResultadoPublicacion[]> {
  const respuesta = await api.post<
    RowsEnvelope<{ publicacion: ResultadoPublicacion[] }> | { publicacion: ResultadoPublicacion[] }
  >(`${base(input.actividadId)}/publicar`, {
    ESTUDIANTES: input.estudiantes,
    MOTIVO: input.motivo?.trim() || null,
  })
  return unwrapRow(respuesta).publicacion ?? []
}

/** `POST .../estudiantes/:ESTUDIANTE/valoracion-alternativa`. */
async function valoracionAlternativa(input: ValoracionAlternativaInput): Promise<number> {
  const archivos: number[] = []
  for (const archivo of input.archivos ?? []) archivos.push(await subirArchivoActividad(input.actividadId, archivo))
  const respuesta = await api.post<
    RowsEnvelope<{ fn_cuestionario_valoracion_alternativa: number }> | { fn_cuestionario_valoracion_alternativa: number }
  >(`${base(input.actividadId)}/estudiantes/${input.pkTactividadEstudiante}/valoracion-alternativa`, {
    PORCENTAJE: input.porcentaje,
    MOTIVO: input.motivo.trim(),
    ARCHIVOS: archivos,
    ENLACE: input.enlace?.trim() || null,
  })
  return Number(unwrapRow(respuesta).fn_cuestionario_valoracion_alternativa)
}

interface GuardarOptions {
  mutationConfig?: MutationConfig<typeof guardarCuestionario>
}
interface HabilitarOptions {
  mutationConfig?: MutationConfig<typeof habilitarCuestionario>
}
interface RetirarOptions {
  mutationConfig?: MutationConfig<typeof retirarCuestionario>
}
interface GuardarAdaptacionOptions {
  mutationConfig?: MutationConfig<typeof guardarAdaptacion>
}
interface QuitarAdaptacionOptions {
  mutationConfig?: MutationConfig<typeof quitarAdaptacion>
}
interface CalificarOptions {
  mutationConfig?: MutationConfig<typeof calificarIntento>
}
interface PublicarOptions {
  mutationConfig?: MutationConfig<typeof publicarCuestionario>
}
interface ValoracionOptions {
  mutationConfig?: MutationConfig<typeof valoracionAlternativa>
}

export function useGuardarCuestionarioMutation({ mutationConfig }: GuardarOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: guardarCuestionario,
    onSuccess: (result, variables, ...rest) => {
      invalidarCuestionario(queryClient, variables.actividadId)
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}

export function useHabilitarCuestionarioMutation({ mutationConfig }: HabilitarOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: habilitarCuestionario,
    onSuccess: (result, actividadId, ...rest) => {
      invalidarCuestionario(queryClient, actividadId)
      onSuccess?.(result, actividadId, ...rest)
    },
    ...restConfig,
  })
}

export function useRetirarCuestionarioMutation({ mutationConfig }: RetirarOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: retirarCuestionario,
    onSuccess: (result, actividadId, ...rest) => {
      invalidarCuestionario(queryClient, actividadId)
      onSuccess?.(result, actividadId, ...rest)
    },
    ...restConfig,
  })
}

export function useGuardarAdaptacionCuestionarioMutation({
  mutationConfig,
}: GuardarAdaptacionOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: guardarAdaptacion,
    onSuccess: (result, variables, ...rest) => {
      invalidarCuestionario(queryClient, variables.actividadId)
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}

export function useQuitarAdaptacionCuestionarioMutation({ mutationConfig }: QuitarAdaptacionOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: quitarAdaptacion,
    onSuccess: (result, variables, ...rest) => {
      invalidarCuestionario(queryClient, variables.actividadId)
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}

export function useCalificarIntentoMutation({ mutationConfig }: CalificarOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: calificarIntento,
    onSuccess: (result, variables, ...rest) => {
      invalidarRevisionCuestionario(queryClient, variables.actividadId)
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}

export function usePublicarCuestionarioMutation({ mutationConfig }: PublicarOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: publicarCuestionario,
    onSuccess: (result, variables, ...rest) => {
      invalidarRevisionCuestionario(queryClient, variables.actividadId)
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}

export function useValoracionAlternativaMutation({ mutationConfig }: ValoracionOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}
  return useMutation({
    mutationFn: valoracionAlternativa,
    onSuccess: (result, variables, ...rest) => {
      invalidarRevisionCuestionario(queryClient, variables.actividadId)
      onSuccess?.(result, variables, ...rest)
    },
    ...restConfig,
  })
}
