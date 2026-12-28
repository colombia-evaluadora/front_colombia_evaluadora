import { useQuery, useQueryClient } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { estadoDerivadoToStatus } from "@/features/planeador/lib/estado-derivado"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import { paresToQueryParam, type ActividadTabPair } from "@/features/planeador/api/query/use-actividades-tabs-query"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { toDocenteDueno, type DocenteDuenoRow } from "@/features/planeador/lib/docente-dueno"
import {
  conAlcance,
  setAlcanceQuery,
  usePlaneadorDocenteScope,
  type PlaneadorAlcanceParams,
} from "@/features/planeador/hooks/use-planeador-docente-scope"
import { railDelDia } from "@/features/planeador/lib/rail-guardado"
import { filtrarActividades, nombreInstrumento } from "@/features/planeador/lib/planeador-sin-red"
import { useConnectivity } from "@/lib/offline/use-connectivity"
import { TTL_OFFLINE, offlineMeta } from "@/lib/offline/query-meta"
import { motivoNoEditableDeFila, motivoPorCausa, tieneResultadosDeFila } from "@/features/planeador/lib/actividad-editable"

/**
 * `GET /planeador/actividades/mias` (V250, ver colección Postman
 * `planeador-pantalla-principal`) — listado del docente autenticado
 * (resuelto del token) para el rail izquierdo, reemplaza el hack de
 * traer TODO con `size=500` y filtrar/paginar
 * en el cliente: acá `search`/`estados` ya filtran del lado del servidor y
 * `size`/`offset` paginan de verdad (con default 20/0 si se omiten).
 *
 * La fila es un RESUMEN, no el detalle completo de `Actividad` — por eso se
 * mapea rellenando con valores vacíos/neutros los campos que esta lista no
 * trae (materiales, rúbrica, adaptaciones, etc.): la card del rail
 * (`ActividadCard`) y sus diálogos de eliminar/exportar solo leen
 * `id`/`nombre`/`asignatura`/`grado`/`grupo`/`status`/`evaluados`/
 * `totalEstudiantes`, así que el resto nunca se renderiza desde acá. Abrir
 * la actividad (panel de detalle) pega aparte a
 * `useActividadDetalleQuery`, que sí trae todo.
 */
interface ActividadMiaRow extends DocenteDuenoRow {
  // `null` únicamente en la fila-centinela de un día vacío (ver `?dia=`
  // abajo): ese día no tiene ninguna actividad vigente, pero la fila igual
  // llega para traer `dia_anterior`/`dia_siguiente` y no dejar al usuario
  // sin forma de salir del día vacío.
  pk_tactividad: number | null
  titulo: string
  estado: string
  // Vienen como datetime ISO completo ("2026-09-01T00:00:00.000Z"),
  // confirmado contra el backend real — no como `yyyy-MM-dd` plano
  // (así lo mostraba, de forma solo ilustrativa, el ejemplo de la
  // colección Postman). Se normalizan a `yyyy-MM-dd` acá mismo.
  fecha_inicio: string
  fecha_cierre: string
  asignatura: string | null
  grupo: string | null
  /** Confirmado real (colección Postman `planeador-delta-cambios`, punto
   *  3.1): antes el resumen no traía grado, solo `grupo` — ahora llegan
   *  estos cuatro, con `grado_grupo` ya resuelto por el backend (ver el
   *  comentario de `Actividad.gradoGrupo`). */
  fk_tgrado: number | null
  grado: string | null
  grado_codigo: string | null
  grado_grupo: string | null
  unidad: string | null
  instrumento_evaluacion: string | null
  ponderacion: number | null
  es_evaluativa: "S" | "N"
  /** sso V481/V511 — Regla 13, ver `Actividad.rotuloEjecucion`. */
  rotulo_ejecucion?: string
  /** Nuevo en el listado (antes había que abrir el detalle para saberlo) —
   *  opcional para tolerar una respuesta vieja sin la columna. */
  es_recuperacion?: "S" | "N"
  /** `fn_actividad_es_formativa` (V243/V472) -- opcional para tolerar una
   *  respuesta vieja sin la columna; sin ella se asume NO formativa, mismo
   *  default que `esActividadFormativa` en `actividad-formativa.ts`. */
  es_formativa?: boolean
  estudiantes_asignados: number
  estudiantes_evaluados: number
  /** Regla 37 (sso V553): `editable` 'S'/'N' y el motivo cuando es 'N'.
   *  Opcionales: una respuesta vieja sin ellos cae a `evaluados`. */
  editable?: "S" | "N" | null
  motivo_no_editable?: string | null
  /** Reglas 38/39 (sso V553/V492.4): 'S' si tiene resultados; "Eliminar" llega deshabilitado. */
  tiene_resultados?: "S" | "N" | null
  tipo_actividad?: string | null
  replicada_en?: string | null
  puede_modificar?: "S" | "N" | null
  puede_eliminar?: "S" | "N" | null
  puede_replicar?: "S" | "N" | null
  puede_registrar?: "S" | "N" | null
  modalidad_recuperacion?: string | null
  /** Por qué no se puede eliminar (Regla 40). */
  causa_no_eliminar?: "APLICACION" | "RESULTADOS" | "REFUERZO" | "CUESTIONARIO" | null
  total_count: number
  // Presentes (no NULL) solo cuando se manda `?dia=` — sin él, "nada cambia
  // del comportamiento anterior" y vienen NULL (colección Postman 4.1/8.3).
  dia?: string | null
  dia_anterior?: string | null
  dia_siguiente?: string | null
}

function toDateOnly(value: string): string {
  return value.slice(0, 10)
}

function sn(value: "S" | "N" | null | undefined): boolean | undefined {
  return value == null ? undefined : value === "S"
}

function toActividadResumen(row: ActividadMiaRow & { pk_tactividad: number }): Actividad {
  return {
    id: row.pk_tactividad,
    nombre: row.titulo,
    // `tipo_actividad` real ("Trabajo en clase", "Tarea", …) no calza con
    // el union `ActividadTipo` del front (pensado para el form de alta) —
    // no importa acá: la card del rail no lo muestra.
    tipo: "Otro",
    esRecuperacion: row.es_recuperacion === "S",
    // El resumen de "Mis actividades" no trae la config de recuperación
    // (destino/tipoAplicacion/tipoCalculo/%) — la card del rail solo lee
    // `esRecuperacion` para el badge, así que estos quedan vacíos; abrir el
    // detalle real (`useActividadDetalleQuery`) sí los trae.
    recuperacionDestino: "",
    recuperacionActividadId: undefined,
    recuperacionTipoAplicacion: "",
    recuperacionTipoCalculo: "",
    recuperacionValorPonderacion: undefined,
    unidad: { id: 0, nombre: row.unidad ?? "" },
    evidenciasIds: [],
    criteriosUnidadIds: [],
    // El resumen de "Mis actividades" no trae la selección de estudiantes
    // puntuales (no hay endpoint confirmado para leerla, ver el comentario
    // de `Actividad.matriculasIds`) — mismo default que una actividad nueva.
    matriculasIds: [],
    asignarTodoElGrupo: true,
    asignatura: row.asignatura ?? "",
    grado: row.grado ?? "",
    grupo: row.grupo ?? "",
    gradoGrupo: row.grado_grupo ?? undefined,
    gradoId: row.fk_tgrado ?? undefined,
    rotuloEjecucion: row.rotulo_ejecucion,
    fechaInicio: toDateOnly(row.fecha_inicio),
    fechaCierre: toDateOnly(row.fecha_cierre),
    status: estadoDerivadoToStatus(row.estado),
    estadoDerivado: row.estado,
    evaluados: row.estudiantes_evaluados,
    totalEstudiantes: row.estudiantes_asignados,
    motivoNoEditable: motivoNoEditableDeFila(row),
    tieneResultados: tieneResultadosDeFila(row),
    tipoActividadNombre: row.tipo_actividad ?? undefined,
    replicadaEn: row.replicada_en ?? undefined,
    puedeModificar: sn(row.puede_modificar),
    puedeEliminar: sn(row.puede_eliminar),
    puedeReplicar: sn(row.puede_replicar),
    puedeRegistrar: sn(row.puede_registrar),
    modalidadRecuperacion: row.modalidad_recuperacion ?? undefined,
    motivoNoEliminar: motivoPorCausa(row.causa_no_eliminar),
    materiales: "",
    recursos: [],
    duracionEstimada: "",
    semana: "",
    modalidad: "Presencial",
    esEvaluativa: row.es_evaluativa === "S",
    esFormativa: row.es_formativa === true,
    instrumento: row.instrumento_evaluacion ?? "",
    ponderacion: row.ponderacion ?? 0,
    generaEvidencias: false,
    tipoEvidencia: "",
    requiereValidacion: false,
    observaciones: "",
    contenidos: [],
    objetivos: [],
    descripcionUnidad: [],
    rubrica: { id: 0, criterios: [] },
    listaCotejo: { id: 0, items: [] },
    escalaValoracion: {
      id: 0,
      tipo: "Numérica",
      criterios: [],
    },
    instrumentoPersonalizado: {
      descripcion: "",
      tipoEvidenciaEsperada: "",
      metodoValoracion: "",
      requiereArchivo: false,
      requiereRespuestaTexto: false,
    },
    adaptaciones: [],
    ...toDocenteDueno(row),
  }
}

export interface UseActividadesMiasParams extends PlaneadorAlcanceParams {
  search?: string
  asignatura?: number
  grupo?: number
  unidad?: number
  periodoEvaluacion?: number
  estados?: string
  diasGracia?: number
  /** `pk_lista_valor` del instrumento de evaluación (filtro "Instrumento"). */
  instrumento?: number
  size?: number
  offset?: number
  /** `yyyy-MM-dd` — paginado por día activo (colección Postman 4.1/8.3):
   *  solo actividades cuya ventana `[fechaInicio, fechaCierre]` CUBRE ese
   *  día. Sin esto, el listado no cambia (comportamiento previo). */
  dia?: string
  /** Pestaña de Rótulo de Ejecución activa (`ActividadTab.pares`, `GET
   *  /planeador/actividades/tabs`) — acota el listado server-side a esos
   *  pares grado+asignatura (sso V526). `undefined` = sin pestaña activa
   *  (una sola pestaña real, o todavía no resolvió): comportamiento actual,
   *  sin cambios. */
  gradoAsignaturaPares?: ActividadTabPair[]
  /** `PK_TFUNCIONARIO` del docente cuyo planeador se mira (Super Admin/
   *  Coordinador, `?funcionario=`). Lo completa el hook desde
   *  `usePlaneadorDocenteScope`; ausente = alcance del token. */
  funcionario?: number
}

interface ActividadesMiasResult {
  rows: Actividad[]
  totalCount: number
  /** Día `dia_anterior`/`dia_siguiente` que trae la respuesta cuando se pide
   *  `?dia=` — el día OCUPADO más cercano a cada lado (saltando vacíos),
   *  `null` cuando no hay más por ese lado. `undefined` si no se pidió
   *  `?dia=` (no hay de dónde sacarlos). */
  diaAnterior?: string | null
  diaSiguiente?: string | null
}

export async function fetchActividadesMias(
  params: UseActividadesMiasParams,
): Promise<ActividadesMiasResult> {
  const query = new URLSearchParams()
  if (params.search) query.set("search", params.search)
  if (params.asignatura != null) query.set("asignatura", String(params.asignatura))
  if (params.grupo != null) query.set("grupo", String(params.grupo))
  if (params.unidad != null) query.set("unidad", String(params.unidad))
  if (params.periodoEvaluacion != null) query.set("periodo_evaluacion", String(params.periodoEvaluacion))
  if (params.estados) query.set("estados", params.estados)
  if (params.instrumento != null) query.set("instrumento", String(params.instrumento))
  if (params.diasGracia != null) query.set("dias_gracia", String(params.diasGracia))
  if (params.dia) query.set("dia", params.dia)
  setAlcanceQuery(query, params)
  if (params.gradoAsignaturaPares && params.gradoAsignaturaPares.length > 0) {
    query.set("grado_asignatura_pares", paresToQueryParam(params.gradoAsignaturaPares))
  }
  query.set("size", String(params.size ?? 20))
  query.set("offset", String(params.offset ?? 0))

  const rawRows = await evalCol.getRows<ActividadMiaRow>(`/planeador/actividades/mias?${query}`)
  const first = rawRows[0]
  // Fila-centinela de un día vacío: todas las columnas de negocio vienen
  // NULL (`pk_tactividad` incluido) y `total_count: 0` — no es una
  // actividad real, se descarta del listado pero sus `dia_*` sí sirven.
  const realRows = rawRows.filter(
    (row): row is ActividadMiaRow & { pk_tactividad: number } => row.pk_tactividad !== null,
  )
  return {
    rows: realRows.map(toActividadResumen),
    totalCount: first?.total_count ?? 0,
    diaAnterior: params.dia ? (first?.dia_anterior ?? null) : undefined,
    diaSiguiente: params.dia ? (first?.dia_siguiente ?? null) : undefined,
  }
}

/** Primer tanteo de `fetchTodasLasActividadesMias`. Con menos que esto casi
 *  siempre hacen falta dos viajes; con más, se pide de sobra en el caso
 *  normal. El segundo viaje solo ocurre si el docente supera esta cifra. */
const TAMANO_TANTEO = 200

/**
 * TODAS las actividades del docente, sin los filtros del rail.
 *
 * El listado de la pantalla va acotado por `dia` (el día activo de la barra
 * "Hoy | ‹ ›", que por defecto es hoy), `search` y `estados`, y además
 * paginado de a 50. Eso está bien para el rail, pero "Exportar todo" no
 * puede salir de ahí: exportaría solo las actividades vigentes en el día
 * que se esté mirando.
 *
 * Así que esto pide la misma lista SIN ninguno de esos filtros. El backend
 * devuelve `total_count` en cada fila, así que se tantea con
 * {@link TAMANO_TANTEO} y solo si el docente tiene más se repite el pedido
 * con el total exacto — en la práctica, un solo viaje.
 */
export async function fetchTodasLasActividadesMias(
  alcance: PlaneadorAlcanceParams & { gradoAsignaturaPares?: ActividadTabPair[] } = {},
): Promise<Actividad[]> {
  const primera = await fetchActividadesMias({ size: TAMANO_TANTEO, offset: 0, ...alcance })
  if (primera.totalCount <= primera.rows.length) return primera.rows
  const completa = await fetchActividadesMias({ size: primera.totalCount, offset: 0, ...alcance })
  return completa.rows
}

export function useActividadesMiasQuery(params: UseActividadesMiasParams) {
  const scope = usePlaneadorDocenteScope()
  const conDocente = conAlcance(params, scope)
  const offline = useConnectivity().status === "offline"
  // Solo lectura de lo que dejó "Preparar" (no descarga nada por su cuenta).
  const { size: _size, offset: _offset, dia, search, estados, instrumento, ...alcance } = conDocente
  const todas = useQuery({
    meta: offlineMeta(TTL_OFFLINE.grupo),
    queryKey: planeadorKeys.actividades.miasTodas(alcance),
    queryFn: () => fetchTodasLasActividadesMias(alcance),
    enabled: false,
  })
  const queryClient = useQueryClient()
  // Sin red: el rail de cualquier día, búsqueda, estado o instrumento sale del listado completo
  // (`planeador-sin-red`). Derivable = la query exacta no se pide (el banner no la cuenta).
  const instrumentoNombre = nombreInstrumento(queryClient, instrumento)
  const derivable = offline && todas.data !== undefined && Boolean(dia) && instrumentoNombre !== undefined
  const query = useQuery({
    meta: offlineMeta(TTL_OFFLINE.grupo),
    queryKey: planeadorKeys.actividades.mias(conDocente),
    queryFn: () => fetchActividadesMias(conDocente),
    enabled: scope.consultasHabilitadas && !derivable,
    placeholderData: (previous) => previous,
    staleTime: 1000 * 30,
  })
  const sinDato = query.data === undefined || query.isPlaceholderData
  if (derivable && sinDato && todas.data && dia) {
    return {
      ...query,
      data: railDelDia(filtrarActividades(todas.data, { search, estados, instrumentoNombre }), dia),
      isPending: false,
      isError: false,
      error: null,
      isPlaceholderData: false,
      dataUpdatedAt: todas.dataUpdatedAt,
    }
  }
  return query
}
