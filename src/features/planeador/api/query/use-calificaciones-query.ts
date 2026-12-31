import { queryOptions, useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { env } from "@/config/env"

import type {
  AdaptacionArchivo,
  AdaptacionEstudiante,
  CalificacionEstudiante,
  HomologadaDetalle,
  EstadoAprobacion,
  EstadoAsistencia,
  EstadoResultado,
  NotaCriterio,
} from "@/features/planeador/api/types/calificacion"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { esInstrumentoCuestionario } from "@/features/planeador/api/query/use-instrumento-evaluacion-catalog"
import { textoNotaAnterior } from "@/features/planeador/lib/registro-formativo"
import { estudiantesMeta } from "@/lib/offline/query-meta"

function calificacionesUrl(id: number, fecha?: string): string {
  const base = `/planeador/actividades/${id}/calificaciones`
  return fecha ? `${base}?fecha=${fecha}` : base
}

/**
 * Fila real de `GET /planeador/actividades/:id/calificaciones` (confirmada
 * en vivo, colección Postman `planeador-guia-completa`, 7.8) — escalares
 * sueltos, sin los objetos anidados `asistencia`/`notas` que espera
 * `CalificacionEstudiante`. `pk_tactividad_estudiante` es el id real que
 * exigen 7.1/7.7 (`PUT/GET .../estudiantes/:ID/...`), NO `pk_tmatricula`.
 *
 * La asistencia es la de la actividad (fecha fin si ya se tomó, si no el
 * primer día; o la marcada en el Planeador). `tipo_asistencia_valor` viene
 * `null` si el estudiante todavía no tiene asistencia.
 */
export interface CalificacionRow {
  pk_tactividad_estudiante: number
  pk_tmatricula: number
  nombre_estudiante: string
  instrumento: string | null
  /** Eco de `?fecha=` (hoy por defecto), NO una fecha con asistencia — para
   *  `BODY.FECHA` va `fecha_asistencia` (V442). */
  fecha: string
  /** V442/V443: el día, dentro de la ventana de la actividad, en que ESE
   *  estudiante tiene asistencia que el gate acepta. `null` = todavía no se
   *  puede calificar ni observar. */
  fecha_asistencia: string | null
  es_formativa: boolean | null
  pk_tasistencia: number | null
  fk_tlv_tipo_asistencia: number | null
  tipo_asistencia: string | null
  asistencia_observacion: string | null
  fk_soporte_archivo: number | null
  calificacion: number | null
  nota_homologada: number | null
  calificable: "S" | "N"
  nota_observacion: string | null
  evidencia_enlace?: string | null
  /** `VALOR` del catálogo MOMENTO_REGISTRO (INICIO/PROCESO/CIERRE). */
  momento?: string | null
  /** `1` Asistió, `2` No asistió, `5` Llegó tarde (3/6 solo en históricos). */
  tipo_asistencia_valor: string | null
  /** Hay excusa (archivo) ese día. */
  asistencia_justificada: boolean | null
  /** `false` si ya hay nota u observación. */
  asistencia_editable: boolean | null
  estado_resultado: EstadoResultado | null
  /** Regla 55: corrección pendiente de aprobación (la nota vigente no cambia). */
  solicitud_pendiente?: boolean | null
  nota_propuesta_homologada?: number | null
  /** Body de calificar de esa corrección (null si vino de un bloque). */
  calificacion_propuesta?: unknown
  /** Captura por criterio (`detalle`), la misma que devuelve `GET .../nota`. */
  resultado_instrumento?: { detalle?: unknown; resumen?: string | null } | null
  /** Desempeño de la nota ("Bajo", "Alto"…). */
  valoracion?: string | null
  cursando?: boolean | null
  estado_matricula?: string | null
  registrado?: boolean | null
  tiene_adaptacion?: boolean | null
  adaptacion_instrumento?: unknown
  homologada?: boolean | null
  pendiente_nivelacion?: boolean | null
  nota_original?: number | null
  tope_recuperacion?: boolean | null
  estado_aprobacion?: string | null
  motivo_rechazo?: string | null
  es_origen_refuerzo?: boolean | null
  puede_eliminar?: boolean | null
  homologada_detalle?: HomologadaDetalle | null
  periodo_nombre?: string | null
  adaptacion_detalle?: AdaptacionRow[] | null
}

interface AdaptacionRow {
  pkAdaptacion: number
  tipo?: string | null
  descripcion?: string | null
  usaVersionModificada?: boolean | "S" | "N" | null
  url?: string | null
  nombrePlantilla?: string | null
  ajustesPiar?: { pkAjuste: number; ajuste: string }[] | null
  archivos?: AdaptacionArchivo[] | null
}

function toAdaptaciones(detalle: AdaptacionRow[] | null | undefined): AdaptacionEstudiante[] {
  if (!Array.isArray(detalle)) return []
  return detalle.map((a) => ({
    pkAdaptacion: a.pkAdaptacion,
    tipo: a.tipo ?? null,
    descripcion: a.descripcion ?? null,
    usaVersionModificada: a.usaVersionModificada === true || a.usaVersionModificada === "S",
    url: a.url ?? null,
    nombrePlantilla: a.nombrePlantilla ?? null,
    ajustesPiar: a.ajustesPiar ?? [],
    archivos: a.archivos ?? [],
  }))
}

const ESTADOS_APROBACION: readonly EstadoAprobacion[] = ["SIN_ENVIAR", "PENDIENTE", "APROBADO", "RECHAZADO"]

export function toEstadoAprobacion(valor: string | null | undefined): EstadoAprobacion | null {
  return ESTADOS_APROBACION.find((e) => e === valor) ?? null
}

interface DetalleResultado {
  pkCriterio?: number
  pkNivel?: number | null
  pkItem?: number
  cumplido?: boolean
  criterioIndex?: number | null
  valor?: number | null
  ponderacion?: number | null
}

/** Rúbrica (`pkCriterio`), cotejo (`pkItem`, solo cumplidos) y escala (`criterioIndex`, nulo con un solo criterio). */
export function notasDeResultado(detalle: unknown): NotaCriterio[] {
  if (!Array.isArray(detalle)) return []
  return (detalle as DetalleResultado[]).flatMap((d): NotaCriterio[] => {
    if (d.pkCriterio != null) {
      return [{ criterioId: d.pkCriterio, nivelId: d.pkNivel ?? undefined, valor: d.valor ?? d.ponderacion ?? undefined }]
    }
    if (d.pkItem != null) return d.cumplido ? [{ criterioId: d.pkItem, valor: 100 }] : []
    return [{ criterioId: d.criterioIndex ?? 0, nivelId: d.pkNivel ?? undefined, valor: d.valor ?? undefined }]
  })
}

function toEstadoAsistencia(valor: string | null): EstadoAsistencia {
  switch (valor) {
    case "1":
      return "asistio"
    case "2":
    case "3":
      return "no-asistio"
    case "5":
    case "6":
      return "llego-tarde"
    default:
      return "sin-registrar"
  }
}

export function toCalificacionEstudiante(row: CalificacionRow): CalificacionEstudiante {
  return {
    id: row.pk_tactividad_estudiante,
    matriculaId: row.pk_tmatricula,
    nombres: row.nombre_estudiante,
    // El real no separa nombres/apellidos — viene un solo `nombre_estudiante`.
    apellidos: "",
    asistencia: {
      estado: toEstadoAsistencia(row.tipo_asistencia_valor),
      justificada: row.asistencia_justificada === true,
      justificacion: row.asistencia_observacion ?? undefined,
      adjuntos: row.fk_soporte_archivo != null ? 1 : 0,
      fkSoporteArchivo: row.fk_soporte_archivo,
    },
    // El detalle de notas por criterio vive aparte (`GET .../estudiantes/:ID/nota`,
    // 7.7) — acá solo llega el porcentaje ya resuelto (`calificacion`), no
    // el desglose por criterio que pide `NotaCriterio[]`. Se deja vacío en
    // vez de inventar un criterio sintético; la vista muestra `calificacion`
    // directo en vez de recalcularlo de `notas` (ver el campo de abajo).
    notas: notasDeResultado(row.resultado_instrumento?.detalle),
    calificacion: row.calificacion,
    notaHomologada: row.nota_homologada,
    notaAnterior: row.es_formativa ? textoNotaAnterior(row.calificacion, row.valoracion) : null,
    notaAnteriorDetalle: row.es_formativa ? (row.resultado_instrumento?.resumen ?? null) : null,
    observacion: row.nota_observacion,
    evidenciaEnlace: row.evidencia_enlace ?? null,
    momento: row.momento ?? null,
    fechaAsistencia: row.fecha_asistencia ? row.fecha_asistencia.slice(0, 10) : null,
    noPresento: row.estado_resultado === "NO_PRESENTO",
    estadoResultado: row.estado_resultado ?? undefined,
    asistenciaEditable: row.asistencia_editable !== false,
    solicitudPendiente: row.solicitud_pendiente === true,
    notaPropuestaHomologada: row.nota_propuesta_homologada ?? null,
    calificacionPropuesta: row.calificacion_propuesta ?? null,
    cursando: row.cursando !== false,
    estadoMatricula: row.estado_matricula ?? null,
    registrado: row.registrado === true,
    tieneAdaptacion: row.tiene_adaptacion === true,
    notaPorCuestionario: esInstrumentoCuestionario(row.instrumento),
    adaptacionInstrumento: row.adaptacion_instrumento ?? null,
    adaptaciones: toAdaptaciones(row.adaptacion_detalle),
    homologada: row.homologada === true,
    homologadaDetalle: row.homologada_detalle ?? null,
    pendienteNivelacion: row.pendiente_nivelacion === true,
    periodoNombre: row.periodo_nombre ?? null,
    notaOriginal: row.nota_original ?? null,
    topeRecuperacion: row.tope_recuperacion === true,
    estadoAprobacion: toEstadoAprobacion(row.estado_aprobacion),
    motivoRechazo: row.motivo_rechazo ?? null,
    esOrigenRefuerzo: row.es_origen_refuerzo === true,
    puedeEliminar: row.puede_eliminar === true,
  }
}

/**
 * Calificaciones (asistencia + notas) de una actividad. El sobre `{rows:
 * [...]}` es igual en mock y real; lo que cambia es la forma de cada fila
 * — el mock ya entrega `CalificacionEstudiante` completa, el real entrega
 * `CalificacionRow` y hay que traducirla (`toCalificacionEstudiante`).
 */
async function fetchCalificaciones(id: number, fecha?: string): Promise<CalificacionEstudiante[]> {
  const rows = await evalCol.getRows<CalificacionEstudiante | CalificacionRow>(
    calificacionesUrl(id, fecha),
  )
  if (env.ENABLE_API_MOCKING) return rows as CalificacionEstudiante[]
  return (rows as CalificacionRow[]).map(toCalificacionEstudiante)
}

/**
 * Mismo query que `useCalificacionesQuery`, como `queryOptions` — para la
 * Planilla, que necesita pedir las calificaciones de VARIAS actividades a la
 * vez con `useQueries` en vez de un solo `useQuery` por id.
 */
export function calificacionesQueryOptions(id: number, fecha?: string) {
  return queryOptions({
    meta: estudiantesMeta(),
    queryKey: planeadorKeys.actividad.calificaciones(id, fecha),
    queryFn: () => fetchCalificaciones(id, fecha),
    staleTime: 1000 * 60,
  })
}

/** `fecha` (`yyyy-MM-dd`) es la que el backend cruza con la asistencia. Sin
 *  ella cae a `CURRENT_DATE` del servidor, que puede no ser el día de la
 *  actividad — y entonces la columna ASISTENCIA dice "sin registrar" aunque la
 *  asistencia esté tomada. */
export function useCalificacionesQuery(id: number | undefined, fecha?: string) {
  return useQuery({
    meta: estudiantesMeta(),
    queryKey:
      id !== undefined
        ? planeadorKeys.actividad.calificaciones(id, fecha)
        : planeadorKeys.actividad.calificaciones("none"),
    queryFn: () => fetchCalificaciones(id!, fecha),
    enabled: id !== undefined,
    staleTime: 1000 * 60,
  })
}
