import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { env } from "@/config/env"
import { api } from "@/lib/api-client"
import { evalCol } from "@/lib/eval-col-client"
import { unwrapRow, type RowsEnvelope } from "@/lib/response-envelope"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { recorrerPaginas } from "@/features/planeador/lib/revision-cuestionario"
import type {
  Cuestionario,
  CuestionarioAdaptacion,
  CuestionarioConfig,
  CuestionarioOpcion,
  CuestionarioPregunta,
  IntentoCuestionario,
  RevisionCuestionario,
  RevisionCuestionarioParams,
  RevisionCuestionarioResult,
  RevisionCuestionarioRow,
} from "@/features/planeador/api/types/cuestionario"

interface OpcionRaw {
  pk?: number
  texto?: string
  es_correcta?: boolean
}

interface PreguntaRaw {
  pk?: number
  tipo: string
  enunciado: string
  puntaje_max: number
  opciones?: OpcionRaw[]
}

interface AdaptacionRaw {
  pkTactividadEstudiante: number
  estudiante: string
  tipos?: string[]
  tiempoAdicionalMin?: number | null
  apertura?: string | null
  cierre?: string | null
  version?: { instrucciones?: string | null; preguntas?: PreguntaRaw[] } | null
}

interface CuestionarioRaw {
  existe: boolean
  pkCuestionario?: number
  titulo?: string
  instrucciones?: string
  apertura?: string
  cierre?: string
  duracionMin?: number | null
  intentosPermitidos?: number
  orden?: string
  retroalimentacion?: string
  estado?: CuestionarioConfig["estado"]
  habilitadoEn?: string | null
  tieneIntentos?: boolean
  intentosIniciados?: number
  preguntas?: PreguntaRaw[]
  adaptaciones?: AdaptacionRaw[]
  puedeGuardar?: boolean
  puedeHabilitar?: boolean
  puedeRetirar?: boolean
}

function toOpcion(raw: OpcionRaw): CuestionarioOpcion {
  return { pk: raw.pk, texto: raw.texto ?? "", esCorrecta: raw.es_correcta === true }
}

function toPregunta(raw: PreguntaRaw): CuestionarioPregunta {
  return {
    pk: raw.pk,
    tipo: raw.tipo,
    enunciado: raw.enunciado,
    puntajeMax: Number(raw.puntaje_max),
    opciones: (raw.opciones ?? []).map(toOpcion),
  }
}

function toAdaptacion(raw: AdaptacionRaw): CuestionarioAdaptacion {
  return {
    pkTactividadEstudiante: raw.pkTactividadEstudiante,
    estudiante: raw.estudiante,
    tipos: raw.tipos ?? [],
    tiempoAdicionalMin: raw.tiempoAdicionalMin ?? null,
    apertura: raw.apertura ?? null,
    cierre: raw.cierre ?? null,
    version: raw.version
      ? { instrucciones: raw.version.instrucciones ?? null, preguntas: (raw.version.preguntas ?? []).map(toPregunta) }
      : null,
  }
}

export function toCuestionario(raw: CuestionarioRaw): Cuestionario {
  const config: CuestionarioConfig | null = raw.existe
    ? {
        pkCuestionario: raw.pkCuestionario!,
        titulo: raw.titulo ?? "",
        instrucciones: raw.instrucciones ?? "",
        apertura: raw.apertura ?? "",
        cierre: raw.cierre ?? "",
        duracionMin: raw.duracionMin ?? null,
        intentosPermitidos: raw.intentosPermitidos ?? 1,
        orden: raw.orden ?? "",
        retroalimentacion: raw.retroalimentacion ?? "",
        estado: raw.estado ?? "BORRADOR",
        habilitadoEn: raw.habilitadoEn ?? null,
        tieneIntentos: raw.tieneIntentos === true,
        intentosIniciados: raw.intentosIniciados ?? 0,
        preguntas: (raw.preguntas ?? []).map(toPregunta),
        adaptaciones: (raw.adaptaciones ?? []).map(toAdaptacion),
      }
    : null
  return {
    existe: raw.existe,
    config,
    puedeGuardar: raw.puedeGuardar === true,
    puedeHabilitar: raw.puedeHabilitar === true,
    puedeRetirar: raw.puedeRetirar === true,
  }
}

export function toRevisionCuestionario(row: RevisionCuestionarioRow): RevisionCuestionario {
  return {
    pkTactividadEstudiante: row.pk_tactividad_estudiante,
    estudiante: row.estudiante,
    intentosUsados: row.intentos_usados,
    intentosPermitidos: row.intentos_permitidos,
    estadoRevision: row.estado_revision,
    pkIntentoSeleccionado: row.pk_intento_seleccionado ?? null,
    porcentaje: row.porcentaje == null ? null : Number(row.porcentaje),
    estadoPublicacion: row.estado_publicacion,
    esAlternativa: row.es_alternativa === true,
    puedePublicar: row.puede_publicar === true,
    puedeValorarAlternativa: row.puede_valorar_alternativa === true,
    intentos: (row.intentos ?? []).map((i) => ({
      pk: i.pk,
      numero: i.numero,
      estado: i.estado,
      estadoRevision: i.estado_revision,
      porcentaje: i.porcentaje == null ? null : Number(i.porcentaje),
      inicio: i.inicio ?? null,
      finalizadoEn: i.finalizado_en ?? null,
    })),
    numeroIntentoSeleccionado: row.numero_intento_seleccionado ?? null,
    porcentajeVigente: row.porcentaje_vigente == null ? null : Number(row.porcentaje_vigente),
    notaHomologada: row.nota_homologada == null ? null : Number(row.nota_homologada),
    valoracion: row.valoracion ?? null,
    evidencia: row.evidencia ?? null,
  }
}

/** `GET /planeador/actividades/:ID/cuestionario`: una fila con la columna `cuestionario`. */
async function fetchCuestionario(actividadId: number): Promise<Cuestionario> {
  const respuesta = await api.get<RowsEnvelope<{ cuestionario: CuestionarioRaw }> | { cuestionario: CuestionarioRaw }>(
    `/eval-col/planeador/actividades/${actividadId}/cuestionario`,
  )
  const { cuestionario } = unwrapRow(respuesta)
  if (env.ENABLE_API_MOCKING) return cuestionario as unknown as Cuestionario
  return toCuestionario(cuestionario)
}

export function useCuestionarioQuery(actividadId: number | undefined) {
  return useQuery({
    queryKey: planeadorKeys.cuestionario.detalle(actividadId ?? "none"),
    queryFn: () => fetchCuestionario(actividadId!),
    enabled: actividadId !== undefined,
    staleTime: 1000 * 30,
  })
}

/** Los mocks sirven el dominio ya mapeado y el total en `totalCount`. */
function mockRevision(rows: (RevisionCuestionario & { totalCount?: number })[]): RevisionCuestionarioResult {
  return { rows, totalCount: rows[0]?.totalCount ?? rows.length }
}

/** `GET /planeador/actividades/:ID/cuestionario/estudiantes`: una fila por estudiante de la ejecución. */
async function fetchRevisionCuestionario(params: RevisionCuestionarioParams): Promise<RevisionCuestionarioResult> {
  const query = new URLSearchParams({ page: String(params.page), size: String(params.size) })
  if (params.buscar?.trim()) query.set("search", params.buscar.trim())
  if (params.estadoRevision) query.set("estado_revision", params.estadoRevision)
  if (params.estadoPublicacion) query.set("estado_publicacion", params.estadoPublicacion)
  const rows = await evalCol.getRows<RevisionCuestionarioRow>(
    `/planeador/actividades/${params.actividadId}/cuestionario/estudiantes?${query}`,
  )
  if (env.ENABLE_API_MOCKING) return mockRevision(rows as unknown as RevisionCuestionario[])
  return { rows: rows.map(toRevisionCuestionario), totalCount: rows[0]?.total_count ?? 0 }
}

const TAMANO_PAGINA_TODAS = 200

/** Todos los estudiantes de la actividad, sin búsqueda ni filtros, recorriendo las páginas que haga falta. */
export function useTodasRevisionCuestionarioQuery(actividadId: number, options: { enabled?: boolean; staleTime?: number } = {}) {
  return useQuery({
    queryKey: planeadorKeys.cuestionario.revision(actividadId, "todas"),
    queryFn: () => recorrerPaginas((page) => fetchRevisionCuestionario({ actividadId, page, size: TAMANO_PAGINA_TODAS })),
    enabled: options.enabled ?? true,
    staleTime: options.staleTime ?? 1000 * 10,
  })
}

export function useRevisionCuestionarioQuery(params: RevisionCuestionarioParams | null) {
  return useQuery({
    queryKey: params
      ? planeadorKeys.cuestionario.revision(params.actividadId, {
          buscar: params.buscar ?? "",
          estadoRevision: params.estadoRevision ?? "",
          estadoPublicacion: params.estadoPublicacion ?? "",
          page: params.page,
          size: params.size,
        })
      : planeadorKeys.cuestionario.revision("none", null),
    queryFn: () => fetchRevisionCuestionario(params!),
    enabled: params !== null,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 10,
  })
}

/** `GET /planeador/cuestionario/intentos/:ID`: respuestas del intento con las claves de corrección. */
async function fetchIntentoCuestionario(intentoId: number): Promise<IntentoCuestionario> {
  const respuesta = await api.get<RowsEnvelope<{ intento: IntentoCuestionario }> | { intento: IntentoCuestionario }>(
    `/eval-col/planeador/cuestionario/intentos/${intentoId}`,
  )
  const raw = unwrapRow(respuesta).intento
  return {
    ...raw,
    preguntas: (raw.preguntas ?? []).map((p) => ({
      ...p,
      opciones: p.opciones ?? [],
      respuestaOpciones: p.respuestaOpciones ?? [],
      archivos: p.archivos ?? [],
    })),
  }
}

export function useIntentoCuestionarioQuery(actividadId: number | undefined, intentoId: number | null | undefined) {
  return useQuery({
    queryKey: planeadorKeys.cuestionario.intento(actividadId ?? "none", intentoId ?? "none"),
    queryFn: () => fetchIntentoCuestionario(intentoId!),
    enabled: actividadId !== undefined && intentoId != null,
    staleTime: 0,
  })
}
