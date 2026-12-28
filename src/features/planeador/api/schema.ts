import * as z from "zod"

import { normalizarEstadoUrl } from "@/features/planeador/lib/estado-derivado"

/**
 * Search schema del alta de Unidad. `instrumento` llega cuando se abre desde
 * el botón "Agregar {instrumento}" de una pestaña de `planeador-tabs.tsx`
 * (`GET /planeador/unidades/tabs`) — permite mostrar el título correcto
 * ("Crear Proyecto pedagógico") desde el primer render, sin esperar a que el
 * docente elija un Grado, y acotar los `<Select>` de Grado/Asignatura a los
 * que caen bajo ESE instrumento en vez de todo el catálogo del docente.
 */
export const planeadorUnidadCrearSearchSchema = z.object({
  instrumento: z.string().optional().catch(undefined),
})
export type PlaneadorUnidadCrearSearch = z.infer<typeof planeadorUnidadCrearSearchSchema>

/** Estadística de mis actividades: períodos de evaluación, grupos y «Mostrar» (el `VALOR` de la lista) viven en la URL. */
export const planeadorEstadisticaSearchSchema = z.object({
  periodos: z.array(z.coerce.number()).optional().catch(undefined),
  grupos: z.array(z.coerce.number()).optional().catch(undefined),
  mostrar: z.string().optional().catch(undefined),
})
export type PlaneadorEstadisticaSearch = z.infer<typeof planeadorEstadisticaSearchSchema>

/** Edición de unidad: `instrumento` solo alimenta la miga de pan (el rótulo
 *  de la pestaña desde la que se entró) — la página resuelve el suyo
 *  desde la unidad misma. */
export const planeadorUnidadEditarSearchSchema = z.object({
  instrumento: z.string().optional().catch(undefined),
})

/**
 * Filtro avanzado Sede → Año → Jornada → Docente de Actividades y Unidades
 * (Super Admin, Rector y Coordinador, ver `usePlaneadorDocenteScope`).
 * Números y no strings: el router parsea `?docente=12` como número, y un
 * `z.string()` lo descartaría. Un valor basura cae a `undefined` (no
 * selecciona nada).
 */
const planeadorDocenteSearchShape = {
  /** `PK_TSEDE` (`GET /planeador/filtros/sedes`). */
  sede: z.coerce.number().int().positive().optional().catch(undefined),
  /** Año lectivo (número, p. ej. 2026). */
  ano: z.coerce.number().int().positive().optional().catch(undefined),
  /** `FK_TLV_JORNADA` del periodo académico (`0` = periodo sin jornada). Con
   *  sede y año identifica el periodo académico que viaja como `?periodo=`. */
  jornada: z.coerce.number().int().nonnegative().optional().catch(undefined),
  /** `PK_TFUNCIONARIO` del docente cuyo planeador se mira (solo lectura). */
  docente: z.coerce.number().int().positive().optional().catch(undefined),
}

/**
 * Search schema del listado. La barra superior es la misma de los demás
 * listados: un solo input con la consulta —texto libre + términos
 * `instrumento:(Rúbrica)`— y el panel de filtros avanzados detrás del embudo.
 * Todo lo que se elige ahí vive en la URL para que la vista sea enlazable.
 *
 * `.catch(undefined)` en todos: tolera URLs armadas a mano con basura.
 */
export const planeadorSearchSchema = z.object({
  buscar: z.string().optional().catch(undefined),
  /** Instrumento de evaluación: `pk_lista_valor` del catálogo
   *  `INSTRUMENTO_EVALUACION` (lo que filtran `?instrumento=` de mias/
   *  calendario/stats y `UnidadTematica.instrumentoId`), no el nombre. */
  filtro: z.string().optional().catch(undefined),
  /** Clave de estado de la Regla 93 (`en-curso`, …); las claves viejas de una URL guardada se traducen. */
  estado: z.string().optional().transform(normalizarEstadoUrl).catch(undefined),
  // Actividad abierta en el panel de la derecha. Va en la URL —y no en
  // estado local— para que el detalle sea enlazable y sobreviva al refresh,
  // igual que el resto de los filtros del listado.
  // Con `coerce`: en un enlace `?actividad=123` el router entrega un número (V496.19).
  actividad: z.coerce.string().optional().catch(undefined),
  /** Día activo de la barra "Hoy | MARTES 16 | < >" (`yyyy-MM-dd`), que
   *  pagina el rail por `?dia=` (`GET /actividades/mias`). Ausente = hoy. */
  dia: z.string().optional().catch(undefined),
  /** Modo del panel de detalle de `actividad`: info (default) | grades
   *  (botón "Marcar") | approval (botón "Aprobar"). Va en la URL por el
   *  mismo motivo que `actividad` — enlazable y sobrevive al refresh. */
  modo: z.enum(["info", "grades", "approval"]).optional().catch(undefined),
  /** Solo URLs viejas: resuelve al nivel de enseñanza de esa pestaña de rótulo (el selector de nivel lo reemplazó). */
  rotulo: z.string().optional().catch(undefined),
  /** Pestaña de la página; ausente = calendario. */
  pestana: z.string().optional().catch(undefined),
  /** Nivel de enseñanza elegido (`referenteId`); ausente = todos. Viaja también a Unidades. */
  nivelEnsenanza: z.coerce.number().optional().catch(undefined),
  /** Referente de la pestaña de Ejecuciones abierta desde «Todos los niveles»; acota los registros sin fijar el nivel. */
  referente: z.coerce.number().optional().catch(undefined),
  /** Filtros del listado de actividades (§5): Grado/Grupo, [Área], secuencia y Período de Evaluación. */
  grupo: z.coerce.string().optional().catch(undefined),
  area: z.coerce.string().optional().catch(undefined),
  secuencia: z.coerce.string().optional().catch(undefined),
  periodoEval: z.coerce.string().optional().catch(undefined),
  ...planeadorDocenteSearchShape,
})
export type PlaneadorSearch = z.infer<typeof planeadorSearchSchema>

/**
 * Los campos del panel de filtros avanzados. Strings vacíos en vez de
 * `undefined` porque es lo que espera el form (mismo criterio que el resto
 * de los `*FiltersFormSchema`).
 */
export const planeadorFiltersFormSchema = z.object({
  buscar: z.string(),
  filtro: z.string(),
  estado: z.string(),
  grupo: z.string().optional(),
  area: z.string().optional(),
  secuencia: z.string().optional(),
  periodoEval: z.string().optional(),
})
export type PlaneadorFiltersFormInput = z.input<typeof planeadorFiltersFormSchema>
export type PlaneadorFiltersFormValues = z.infer<typeof planeadorFiltersFormSchema>

/**
 * Search schema de la pestaña "Unidad temática". `unidad` es la que está
 * abierta en el panel derecho; si falta, la página cae a la primera de la
 * lista.
 */
export const planeadorUnidadesSearchSchema = z.object({
  buscar: z.string().optional().catch(undefined),
  filtro: z.string().optional().catch(undefined),
  estado: z.string().optional().catch(undefined),
  unidad: z.string().optional().catch(undefined),
  /** Pestaña de "Unidad temática" activa cuando el docente dicta en más de
   *  un nivel educativo (`GET /planeador/unidades/tabs` trae más de una
   *  fila) — el `instrumento` de esa fila, usado para filtrar el listado
   *  a sus grados/asignaturas. Ver `planeador-tabs.tsx`. */
  instrumento: z.string().optional().catch(undefined),
  /** Nivel de enseñanza elegido (`referenteId`); ausente = el de `instrumento`, o todos. */
  nivelEnsenanza: z.coerce.number().optional().catch(undefined),
  /** Referente de la pestaña de Secuencias abierta desde «Todos los niveles»; acota el listado sin fijar el nivel. */
  referente: z.coerce.number().optional().catch(undefined),
  grado: z.coerce.number().optional().catch(undefined),
  asignatura: z.coerce.number().optional().catch(undefined),
  sedeDocente: z.coerce.number().optional().catch(undefined),
  jornadaDocente: z.coerce.number().optional().catch(undefined),
  ...planeadorDocenteSearchShape,
})
export type PlaneadorUnidadesSearch = z.infer<typeof planeadorUnidadesSearchSchema>

/**
 * Search schema del alta de Actividad.
 * - `unidadId` llega cuando se abre esta pantalla desde "Agregar actividad"
 *   dentro de una Unidad temática (`DialogAgregarActividad`) — el form de
 *   alta preselecciona Grado, Asignatura Y la unidad misma en vez de
 *   arrancar en blanco (ver `planeador-crear-actividad-page.tsx`).
 * - `fechaInicio`/`fechaCierre` (`yyyy-MM-dd`) llegan cuando se abre desde
 *   un clic en una celda del calendario mensual (`PlaneadorMonthGrid` vía
 *   `planeador-page.tsx`) — preselecciona esa fecha como inicio Y cierre de
 *   la actividad nueva (el docente puede cambiarlas después).
 */
export const planeadorActividadCrearSearchSchema = z.object({
  unidadId: z.string().optional().catch(undefined),
  fechaInicio: z.string().optional().catch(undefined),
  fechaCierre: z.string().optional().catch(undefined),
  /** Llega desde "Agregar {rótulo plural}" de una pestaña de Actividades
   *  (`planeador-tabs.tsx`, `GET /planeador/actividades/tabs`) — acota
   *  Grado/Asignatura a esa pestaña desde el primer render, mismo criterio
   *  que `instrumento` en `planeadorUnidadCrearSearchSchema`. */
  rotulo: z.string().optional().catch(undefined),
})
export type PlaneadorActividadCrearSearch = z.infer<typeof planeadorActividadCrearSearchSchema>

/**
 * El recurso completo viaja en el search de esta ruta (no hay endpoint por
 * id: un recurso recién agregado en el form de Actividad vive solo en el
 * estado del form hasta que se guarda). `tipo` llega como string suelto
 * —no como el literal `RecursoTipo`— porque `zod` no puede validar un
 * union literal arbitrario tipado en otro archivo sin duplicarlo acá.
 */
export const planeadorRecursoPreviewSearchSchema = z.object({
  tipo: z.string().optional().catch(undefined),
  url: z.string().optional().catch(undefined),
  fuente: z.string().optional().catch(undefined),
  titulo: z.string().optional().catch(undefined),
  descripcion: z.string().optional().catch(undefined),
  /**
   * `PK_TARCHIVO` de un material de tipo "Archivo" ya guardado. Va como
   * número: es lo que la vista previa le pasa a `useArchivoViewUrl` para
   * acuñar el token con el que se puede leer el binario. Un recurso recién
   * elegido en el formulario no lo trae — ese viaja por `url` como blob.
   */
  archivoId: z.coerce.number().optional().catch(undefined),
})
export type PlaneadorRecursoPreviewSearch = z.infer<typeof planeadorRecursoPreviewSearchSchema>

/** Columnas por las que ordena el back el seguimiento de adaptaciones (`ORDEN_POR`). */
export const ORDEN_SEGUIMIENTO = ["adaptacion", "estudiante", "aplicacion", "fecha"] as const

/** Seguimiento de adaptaciones de una actividad: búsqueda, orden y paginación en la URL. */
export const planeadorSeguimientoAdaptacionesSearchSchema = z.object({
  buscar: z.string().optional().catch(undefined),
  sortBy: z.enum(ORDEN_SEGUIMIENTO).optional().catch(undefined),
  sortDir: z.enum(["asc", "desc"]).optional().catch(undefined),
  page: z.coerce.number().catch(0).default(0),
  pageSize: z.coerce.number().catch(10).default(10),
})
