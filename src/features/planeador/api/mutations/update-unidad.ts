import { useMutation, useQueryClient } from "@tanstack/react-query"
import { writeConfig, type WriteRequest } from "@/lib/offline/outbox/write-request"

import { api } from "@/lib/api-client"
import { env } from "@/config/env"
import type { MutationConfig } from "@/lib/react-query"
import { resolveCalculoDefinitivaId } from "@/features/planeador/api/query/catalogos-lista-valor"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import { invalidarUnidad } from "@/features/planeador/api/query/invalidar-listados-actividades"

/** Sin `criterios`/`actividades`: se editan aparte en sus pestañas. */
export type UnidadInfoGeneral = Omit<UnidadTematica, "id" | "criterios" | "actividades">

/**
 * El backend exige título en todos los contenidos o en ninguno (22023):
 * `CONTENIDOS_TITULOS` solo viaja si todas las secciones tienen uno.
 */
export function contenidosABody(
  contenidos: UnidadInfoGeneral["contenidos"],
): { CONTENIDOS: string[]; CONTENIDOS_TITULOS?: string[] } {
  const descripciones = contenidos.map((c) => c.descripcion)
  const titulos = contenidos.map((c) => c.titulo?.trim() ?? "")
  const todosConTitulo = contenidos.length > 0 && titulos.every((t) => t !== "")
  return todosConTitulo ? { CONTENIDOS: descripciones, CONTENIDOS_TITULOS: titulos } : { CONTENIDOS: descripciones }
}

export interface UpdateUnidadInput {
  unidadId: number
  data: UnidadInfoGeneral
  /** Versión que vio el docente (`UnidadTematica.version`) → `BASE_VERSION` (409 si cambió). */
  baseVersion?: number | null
}

/** Actividad cuyo peso/puntaje se convirtió al cambiar el cálculo de la unidad (Regla 28). */
export interface ActividadAfectada {
  pk: number
  titulo: string
}

interface UpdateUnidadResponse {
  status: "ok" | "error"
  message?: string
  unidad?: UnidadTematica
  /** `actividades_afectadas` del backend real; el mock siempre lo deja vacío. */
  actividadesAfectadas: ActividadAfectada[]
  /** Textos del backend tras recalcular al cambiar la forma de cálculo (R18). */
  mensajeAjuste?: string | null
  alertaNormalizacion?: string | null
}

interface UpdateUnidadRealRow {
  pk_tunidad?: number
  actividades_afectadas?: ActividadAfectada[]
  mensaje_ajuste?: string | null
  alerta_normalizacion?: string | null
}

/** Nota máxima (R34) → `PONDERACION`: % del máximo del formato de la escala. */
export function notaMaximaAPct(data: Pick<UnidadInfoGeneral, "notaMaxima" | "formatoMaximo">): number | undefined {
  if (data.notaMaxima == null || !data.formatoMaximo) return undefined
  return Math.round((data.notaMaxima / data.formatoMaximo) * 100 * 10000) / 10000
}

/** PUT parcial: campo ausente preserva el valor; grado/asignatura solo si se re-eligieron. */
export async function updateUnidad(
  { unidadId, data, baseVersion }: UpdateUnidadInput,
  req?: WriteRequest,
): Promise<UpdateUnidadResponse> {
  if (env.ENABLE_API_MOCKING) {
    const result = await api.put<Omit<UpdateUnidadResponse, "actividadesAfectadas">>(
      `/eval-col/planeador/unidades/${unidadId}`,
      baseVersion != null ? { ...data, BASE_VERSION: baseVersion } : data,
      writeConfig(req),
    )
    return { ...result, actividadesAfectadas: [] }
  }
  const body: Record<string, unknown> = {
    NOMBRE: data.nombre,
    DESCRIPCION: data.descripcion,
    OBJETIVOS: data.objetivos,
    ...contenidosABody(data.contenidos),
  }
  // Formativo (Preescolar) no tiene forma de cálculo ni nota máxima: no se envían.
  if (data.enfoquePedagogico !== "Formativo") {
    body.FK_TLV_CALCULO_DEFINITIVA = data.calculoId ?? (await resolveCalculoDefinitivaId(data.metodoCalculo))
    const ponderacion = notaMaximaAPct(data)
    if (ponderacion != null) body.PONDERACION = ponderacion
  }
  if (data.gradoId != null) body.FK_TGRADO = data.gradoId
  if (data.asignaturaId != null) body.FK_TASIGNATURA = data.asignaturaId
  // Sin `FK_TLV_INSTRUMENTO_EVALUACION`: el instrumento se deriva de las actividades.
  // `ENUNCIADOS` reemplaza la lista completa: un array vacío desvincula todos.
  body.ENUNCIADOS = data.enunciadosDba.map((enunciado) => enunciado.id)
  if (baseVersion != null) body.BASE_VERSION = baseVersion
  const row = await api.put<UpdateUnidadRealRow>(`/eval-col/planeador/unidades/${unidadId}`, body, writeConfig(req))
  return {
    status: "ok",
    actividadesAfectadas: row.actividades_afectadas ?? [],
    mensajeAjuste: row.mensaje_ajuste ?? null,
    alertaNormalizacion: row.alerta_normalizacion ?? null,
  }
}

interface UseUpdateUnidadOptions {
  mutationConfig?: MutationConfig<typeof updateUnidad>
}

/** Invalida unidades y todo lo que muestra sus actividades (`invalidarUnidad`). */
export function useUpdateUnidad({ mutationConfig }: UseUpdateUnidadOptions = {}) {
  const queryClient = useQueryClient()
  const { onSuccess, ...restConfig } = mutationConfig ?? {}

  return useMutation({
    mutationFn: (input: UpdateUnidadInput) => updateUnidad(input),
    onSuccess: (data, variables, ...rest) => {
      // Nombre, método de cálculo (convierte pesos/puntajes, Regla 28) y
      // grado/asignatura se ven en las actividades, el calendario y la planilla.
      invalidarUnidad(queryClient)
      onSuccess?.(data, variables, ...rest)
    },
    ...restConfig,
  })
}
