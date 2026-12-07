import type { ActividadStatus } from "@/features/planeador/api/types/actividad"

/**
 * Modelo de "Unidad temática" del Planeador — la agrupación pedagógica de la
 * que cuelgan las actividades. Es la segunda vista de la pantalla: mismo
 * listado a la izquierda, distinto contenido a la derecha.
 *
 * Comparte `ActividadStatus` con `Actividad` a propósito: es el mismo semáforo
 * y duplicarlo desincronizaría los colores entre las dos vistas.
 */

/** Cómo se combinan las notas de las actividades para dar la nota de la unidad. */
export type MetodoCalculo = "Ponderado" | "Promedio simple" | "Suma de puntos"

/**
 * Enfoque pedagógico del referente curricular asociado a la unidad —
 * mismo catálogo de dos valores que `PEDAGOGICAL_APPROACHES` en
 * `academic-management/curricular-references/api/catalogs.ts`
 * ("Evaluativo" / "Formativo"). Cada unidad temática cuelga de un
 * referente curricular; acá se guarda el enfoque de ese referente
 * directamente en la unidad (sin ir a buscarlo a la tabla de
 * referentes) porque es lo único de él que el Planeador necesita.
 *
 * Gobierna una regla de negocio: una unidad con enfoque FORMATIVO no
 * admite actividades sumativas — el seguimiento formativo no pondera
 * nota. El form de actividad (`form-editar-actividad.tsx`,
 * `EvaluacionSection`) bloquea "¿Es evaluación sumativa?" en "No"
 * cuando la unidad seleccionada es formativa.
 */
export type EnfoquePedagogico = "Evaluativo" | "Formativo"

/**
 * Descripción de un criterio en UN nivel de desempeño puntual. `nombre` es
 * el nombre de la banda: el que traiga la escala de valoración configurada
 * para el nivel educativo de la unidad (`useUnidadValoracionesQuery`; sin
 * escala no hay niveles por defecto); `descripcion` es lo que el docente
 * escribe.
 */
export interface NivelDesempenoCriterio {
  nombre: string
  descripcion: string
  /** `pk_tescala_valoracion` real de esta banda (`useUnidadValoracionesQuery`)
   *  — lo que `POST .../criterios` necesita mandar como
   *  `NIVELES[].fkTescalaValoracion`. `undefined` en datos de mock viejos
   *  que todavía no pasaron por ese endpoint. */
  valoracionId?: number
  /** Rango de la banda en la escala (`rangoMin`/`rangoMax` del backend), para el encabezado «Superior · 9,0 – 10,0». */
  rangoMin?: number | null
  rangoMax?: number | null
}

/**
 * Criterio de la rúbrica de la unidad. NO es el `Criterio` de `Actividad`:
 * acá el criterio se describe en TANTOS niveles de desempeño como tenga la
 * escala de valoración configurada (una columna por nivel en la tabla) —
 * no un número fijo—, mientras que el de la actividad solo guarda el
 * nivel "excelente" y una ponderación.
 */
export interface CriterioUnidad {
  id: number
  nombre: string
  niveles: NivelDesempenoCriterio[]
  /** Regla 27 / QA 71: el solicitante puede editarlo y eliminarlo (es su
   *  autor, o no es docente puro). Lo calcula el backend
   *  (`puede_gestionar` de `fn_unidad_criterio_listar`) con la misma regla
   *  que `fn_unidad_assert_criterio_propietario` aplica al PUT/PATCH.
   *  `undefined` = el backend no lo informa (eval-col sin recrear): se
   *  ofrecen las acciones y decide el backend. */
  puedeGestionar?: boolean
  /** Nombre de quien creó el criterio (para explicar por qué no se edita). */
  autor?: string | null
  /** El backend dice si el autor es quien consulta («Creado por usted», filtro «Solo los míos»). */
  esPropio?: boolean
  /** Regla 106: actividades activas que lo usan y cuántas tienen resultados. */
  actividadesAsociadas?: number
  conResultados?: number
  /** Motivo del backend cuando `puedeGestionar` es false (autoría o criterio en uso); se muestra tal cual. */
  motivoNoGestionable?: string | null
}

/**
 * Actividad vinculada a la unidad, con su peso dentro de ella. Es un
 * registro de vínculo (join), no la actividad completa: `nombre`/`tipo`/
 * `instrumento`/`grupo` quedan congelados acá al momento de vincular
 * —igual que el resto de este modelo, que no vive sincronizado con el
 * de `Actividad`— y `actividadId` es la única referencia real de vuelta
 * a la actividad de origen (`Actividad.id` en `planeadorDb`).
 *
 * Esa referencia es lo que permite calcular, al abrir "Agregar
 * actividad", qué actividades de la unidad TODAVÍA no están vinculadas
 * (`Actividad.unidad.id === unidad.id` y su id no aparece en ningún
 * `UnidadActividad.actividadId` de `unidad.actividades`).
 */
export interface UnidadActividad {
  id: number
  /** Referencia a `Actividad.id` — ver el comentario de arriba. */
  actividadId: number
  nombre: string
  /** Catálogo `TIPO_ACTIVIDAD` (`ActividadTipo`) — "Trabajo en clase",
   *  "Otro", etc. Confirmado contra `fn_unidad_actividades_listar`
   *  (V216/V245): la columna real es `tipo_actividad`, no algo derivado
   *  de `es_evaluativa`. */
  tipo: string
  instrumento: string
  grupo: string
  /** Peso dentro de la unidad, 0-100. Con `metodoCalculo === "Ponderado"`
   *  es lo que el docente edita a mano; con "Suma de puntos" es un
   *  DERIVADO que calcula el backend a partir de `notaMaxima` (ver abajo);
   *  con "Promedio simple" no se usa (columna oculta, ver
   *  `createUnidadActividadesColumns`). */
  ponderacion: number
  /** Puntaje de la actividad (`TACTIVIDAD.NOTA_MAXIMA`, V479) — lo que el
   *  docente edita a mano cuando `metodoCalculo === "Suma de puntos"`; el
   *  backend deriva `ponderacion` de este valor (reparto proporcional
   *  sobre el total del grupo). `null` con cualquier otro método, o si
   *  todavía no se capturó. */
  notaMaxima: number | null
  /** Regla 37: por qué la actividad ya no se edita (con calificaciones,
   *  observaciones o "No presentó", o base de una recuperación), o
   *  `undefined` si se puede. Bloquea su peso/puntaje en línea, "Editar" y
   *  "Desvincular" en la tabla de la unidad. Ver `lib/actividad-editable.ts`. */
  motivoNoEditable?: string
  /** Reglas 38/39: tiene resultados registrados (sso `tiene_resultados`); no
   *  se elimina. `undefined` = el backend no lo dijo. Ver `lib/actividad-editable.ts`. */
  tieneResultados?: boolean
  /** Reglas 39/41 (`puede_desvincular`): con resultados no se desvincula. `undefined` = el backend no lo dijo. */
  puedeDesvincular?: boolean
  /** Motivo del backend (`motivo_no_desvincular`) cuando no se puede desvincular. */
  motivoNoDesvincular?: string | null
  /** Regla 98: el Refuerzo lleva su badge y no tiene peso ni puntaje. */
  esRefuerzo?: boolean
  /** Regla 40 (`puede_eliminar`/`motivo_no_eliminar`): con resultados o siendo base de una recuperación no se elimina. */
  puedeEliminar?: boolean
  motivoNoEliminar?: string | null
}

export interface UnidadTematica {
  id: number
  /** Versión del servidor (`TUNIDAD.VERSION`); solo la trae el detalle. Ver `Actividad.version`. */
  version?: number | null
  nombre: string
  /** Área/competencia — "Comunicativa", "Cognitiva"… */
  area: string
  /** Ver `EnfoquePedagogico`. */
  enfoquePedagogico: EnfoquePedagogico
  status: ActividadStatus
  /** `yyyy-MM-dd`. */
  fechaInicio: string
  /** `yyyy-MM-dd`. */
  fechaFin: string
  descripcion: string
  objetivos: string[]
  /**
   * "Estructura de la Unidad/Proyecto" — cada sección tiene una
   * `descripcion` (texto libre) y, opcionalmente, un `titulo` (sso V492,
   * `TUNIDAD_CONTENIDO.TITULO`, máx. 200) para rotular la sección (p. ej.
   * "Fase 1", "Recursos"). `titulo` queda `undefined`/`""` en secciones
   * creadas antes de V492 o guardadas sin título — no es obligatorio.
   */
  contenidos: { titulo?: string; descripcion: string }[]
  metodoCalculo: MetodoCalculo
  grado: string
  /** Nivel de enseñanza (texto del backend) para el badge «Nivel: …» del detalle. */
  nivelEnsenanza?: string
  asignatura: string
  /** `PK_TGRADO`/`PK_TASIGNATURA` reales. El listado/detalle real (sso
   *  V488) ya los manda (`fk_tgrado`/`fk_tasignatura`, ver `toUnidadTematica`
   *  en `use-unidades-query.ts`) — quedan `undefined` solo contra el mock
   *  viejo o una unidad creada en esta misma sesión de form antes de
   *  guardar (`useDocenteGradoAsignaturaQuery`). Si quedan `undefined` al
   *  editar, `update-unidad.ts` no manda `FK_TGRADO`/`FK_TASIGNATURA` — el
   *  backend real trata el PUT como parcial, así que el grado/asignatura ya
   *  guardados no se tocan. */
  gradoId?: number
  asignaturaId?: number
  /** Cómo se llama "la actividad" para el grado/asignatura de esta unidad
   *  ("Actividad"/"Experiencia"/"Proyecto"…, Regla 13, sso V488/V511) —
   *  nunca hardcodear el literal "Actividad" en pantallas que ya tienen la
   *  unidad cargada. `undefined` solo contra el mock viejo. */
  rotuloEjecucion?: string
  /** Regla 28: el backend recalcula los pesos tras cambiar la forma de cálculo; la pestaña de ejecuciones queda en solo lectura. */
  recalculando?: boolean
  /** Nombre de la forma de cálculo tal como la entrega el catálogo (vacío en Preescolar, sin cálculo). */
  calculoDefinitiva?: string
  /** `pk_lista_valor` de la forma de cálculo (catálogo `/opciones-calculo`); el borrador lo cambia al elegir. */
  calculoId?: number
  /** Rótulo del área ("Asignatura"/"Dimensión"…) — columna del listado. */
  rotuloArea?: string
  /** Banderas del backend (`fn_unidad_listar`/`_buscar_por_pk`): deciden qué
   *  acciones de fila se habilitan. `undefined` = el backend no las informa. */
  puedeModificar?: boolean
  puedeEliminar?: boolean
  /** La usan otros: no se elimina, se cede (Regla 27). */
  puedeCeder?: boolean
  puedeImprimir?: boolean
  /** Actividades del propio usuario vinculadas a la unidad. */
  totalActividadesPropias?: number
  /** ISO con hora. */
  fechaModificacion?: string
  /** Nota máxima en la asignatura: porcentaje 0-100, valor en el formato de la
   *  escala y el formato (máximo numérico de la escala) — Regla 34. */
  notaMaximaPct?: number | null
  notaMaxima?: number | null
  formatoMaximo?: number | null
  /** Docente dueño de la unidad — mismo criterio que `Actividad.docenteId`/
   *  `docenteNombre`/`esPropia` (columnas opcionales del listado). */
  docenteId?: number
  docenteNombre?: string
  esPropia?: boolean
  /** Instrumento de evaluación FIJADO en la unidad (sso V488,
   *  `TUNIDAD.FK_TLV_INSTRUMENTO_EVALUACION`) — mismo catálogo
   *  `INSTRUMENTO_EVALUACION` que ya usa `Actividad.instrumento`, pero es un
   *  dato de la UNIDAD, no de cada actividad: el rótulo del panel
   *  ("Actividades en {instrumento}") ya no depende de que las actividades
   *  vinculadas tengan su propio instrumento configurado (el caso más común
   *  — recién vinculadas — nunca lo tiene). `undefined`/`""` en unidades que
   *  no lo fijaron (todas las anteriores a V488, sin backfill). No
   *  condiciona el instrumento de sus actividades. */
  instrumento?: string
  instrumentoId?: number
  /** Conteo real (`total_actividades` del listado) — la card del rail lo
   *  usa en vez de `actividades.length`, que contra el backend real queda
   *  siempre vacío (esa lista vive en `GET /unidades/:id/actividades`,
   *  aparte del listado/detalle). `undefined` en mock, donde sí alcanza
   *  con `.length`. */
  totalActividades?: number
  /**
   * `false` = la unidad guarda un referente curricular que ya no resuelve
   * (lo desactivaron: `ACTIVE=false` o `ESTADO='I'`) — confirmado real,
   * colección Postman `planeador-delta-cambios`, punto 6. Distinto de "no
   * se acoge a ninguno" (`gradoId`/referente en null con esto en `true`):
   * una unidad con referente muerto no puede ofrecer enunciados/evidencias.
   * `undefined` en mock y en respuestas de antes de este cambio — ahí no
   * hay aviso porque no hay de dónde derivarlo.
   */
  referenteVigente?: boolean
  /**
   * Enunciados de Derechos Básicos de Aprendizaje (DBA) elegidos para esta
   * unidad. Se ofrecen según el Referente Curricular que le corresponde al
   * `grado` (por nivel educativo) — ver `useEnunciadosDbaQuery`. A
   * diferencia de `objetivos`/`contenidos` (texto libre), acá SÍ hace falta
   * el `id` real de cada enunciado: es lo que `POST /planeador/unidades`
   * manda como `ENUNCIADOS: [ids]` (`create-unidad.ts`) y lo que la
   * actividad necesita para saber qué evidencias (nivel 2, hijas de estos
   * enunciados) puede ofrecer para marcar.
   */
  enunciadosDba: { id: number; text: string }[]
  criterios: CriterioUnidad[]
  actividades: UnidadActividad[]
}

/** Sobre que devuelve `QueryPathController`, igual que el de actividades. */
export interface UnidadTematicaQueryResponse {
  rows: UnidadTematica[]
  pageCount: number
  totalCount: number
}
