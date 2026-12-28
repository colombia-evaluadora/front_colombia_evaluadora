/**
 * Modelo de "Actividad" del Planeador — un evento pedagógico con
 * identificación, programación, evaluación, recursos, rúbricas y seguimiento.
 *
 * Coexiste con `Establecimiento Educativo` (calendario académico) y con
 * `Periodos Académicos` (periodos de evaluación), pero es independiente: una
 * actividad es un evento puntual dentro de un periodo.
 *
 * Los nombres están en español para que coincidan con los textos de la UI
 * (los nombres de campo también —no se traducen— porque vienen del backend).
 */

import type { AdaptacionCuestionarioBorrador, CuestionarioBorrador } from "@/features/planeador/api/types/cuestionario"

export type ActividadStatus = "programada" | "en-curso" | "por-calificar" | "retrasada" | "completada"

/**
 * Tipo de actividad pedagógica — el `<Select>` del formulario
 * (`form-editar-actividad.tsx`) y el dropdown de filtros ofrecen lo que
 * traiga el catálogo real `TIPO_ACTIVIDAD` (`useTipoActividadCatalogQuery`),
 * que NO está acotado a un puñado de valores fijos: confirmado contra el
 * backend real, trae opciones como "Trabajo en clase" que no encajan en
 * ningún union corto — por eso es `string` y no un union literal.
 */
export type ActividadTipo = string

export type Modalidad = "Presencial" | "Virtual" | "Híbrida"

export type RecursoTipo = "URL" | "Unidad virtual" | "Archivo"

export interface Recurso {
  id: number
  titulo: string
  fuente: string
  tipo: RecursoTipo
  url: string
  descripcion: string
  /**
   * `PK_TARCHIVO` de un material de tipo "Archivo" YA GUARDADO. Solo lo traen
   * los que vienen del backend: uno recién elegido en el formulario todavía
   * no está subido y viaja como blob URL en `url`.
   *
   * Sirve para dos cosas, y las dos importan:
   *
   * - **Guardar sin perderlo.** `PUT .../materiales` es de reemplazo total y
   *   exige `url` o `fkTarchivo`; sin este id, un archivo guardado se caería
   *   de la lista en el siguiente guardado.
   * - **Previsualizarlo.** Con el id se acuña el token de vista
   *   (`useArchivoViewUrl`) que da una URL servible a un `<img>`/`<video>`.
   */
  archivoId?: number
}

/**
 * Nivel intermedio de desempeño dentro de un criterio de rúbrica. Cada nivel
 * tiene un nombre (la etiqueta que aparece a la izquierda —estilo "Bueno",
 * "Aceptable"—) y una descripción opcional (lo que se muestra en el
 * textarea/Input a la derecha). Vacío si la rúbrica solo registra el nivel
 * "excelente" sin niveles intermedios.
 *
 * `ponderacion` es el peso del nivel dentro del criterio cuando la
 * actividad es sumativa. Es opcional porque la captura del form solo lo
 * muestra si `actividad.esEvaluativa` es `true` (ver `CriterioItem`); en
 * una actividad no sumativa no aplica. Si está, se renderiza como un
 * input numérico al lado del textarea de descripción.
 */
export interface Nivel {
  id: number
  nombre: string
  descripcion: string
  ponderacion?: number
}

export interface Criterio {
  id: number
  nombre: string
  /**
   * "Descripción o Juicio de valor" del criterio (distinta de la
   * `descripcion` de cada nivel, que ya tenía campo propio) —
   * `TACTIVIDAD_RUBRICA_CRITERIO.DESCRIPCION` (sso V22, confirmada en el
   * contrato de `fn_actividad_instrumento_definir_interno`, clave
   * `descripcion` igual que `nombre`). Opcional en el backend: el campo no
   * tenía UI acá, así que nunca viajaba ni al guardar ni al leer.
   */
  descripcion: string
  excelente: string
  /**
   * Peso de "Excelente" dentro del criterio, cuando la actividad es
   * sumativa — mismo campo que `Nivel.ponderacion`, pero "Excelente" no
   * vive en `niveles[]` (es el nivel más alto, first-class en el
   * criterio) así que necesita su propio field. Opcional por la misma
   * razón que el de los niveles: no aplica en una actividad formativa.
   */
  excelentePonderacion?: number
  /** Niveles intermedios de desempeño (entre "bajo" y "excelente"). Vacío si
   *  la rúbrica solo tiene la descripción del nivel más alto. */
  niveles: Nivel[]
  /** 0-100 */
  ponderacion: number
}

export interface Rubrica {
  id: number
  criterios: Criterio[]
}

/**
 * Ítem de una lista de cotejo. Estructura paralela a la rúbrica pero
 * más simple: no hay niveles intermedios ("Bueno"/"Aceptable"/...), solo
 * un `descripcion` por ítem y —opcionalmente, cuando la actividad es
 * sumativa— un `ponderacion`. El form lo muestra al lado del textarea
 * de descripción cuando `actividad.esEvaluativa` es `true`.
 */
export interface ListaCotejoItem {
  id: number
  descripcion: string
  ponderacion?: number
}

export interface ListaCotejo {
  id: number
  items: ListaCotejoItem[]
}

/** "Numérica" mide con un rango de valores (1-5, 1-10, …); "Cualitativa"
 *  mide con niveles nombrados (Excelente/Bueno/Aceptable/…). */
export type EscalaValoracionTipo = "Numérica" | "Cualitativa"

/**
 * Un criterio de la escala de valoración (Reglas 40-42): bloque independiente con su
 * nombre y, según `EscalaValoracion.tipo`,
 * - "Numérica" → "Valor Asignado (Escala)": `valorMinimo`/`valorMaximo` (el máximo se
 *   autocompleta desde el formato de calificación del criterio de evaluación del período
 *   y es editable) + `interpretacion` (texto libre único).
 * - "Cualitativa" → "Escala de Niveles": `niveles` propios (Etiqueta = `nombre`,
 *   Descriptor = `descripcion`, Puntaje = `ponderacion`), precargados desde la escala de
 *   valoración del nivel de enseñanza del grado. Lo que el docente cambie acá queda SOLO
 *   en este criterio de esta actividad. Su valor máximo es el puntaje más alto.
 */
export interface EscalaCriterio {
  id: number
  nombre: string
  /** Solo aplica con `tipo === "Numérica"`. */
  valorMinimo?: number
  /** Solo aplica con `tipo === "Numérica"`. */
  valorMaximo?: number
  /** Solo aplica con `tipo === "Numérica"`. */
  interpretacion: string
  /** Solo aplica con `tipo === "Cualitativa"`. */
  niveles: Nivel[]
}

/**
 * Escala de valoración — alternativa a la rúbrica y a la lista de cotejo cuando
 * `instrumento === "Escala de valoración"` (o "Otro" con ese método). El tipo
 * (Numérica/Cualitativa) es de toda la escala; cada criterio es un bloque
 * independiente (`TACTIVIDAD_ESCALA_CRITERIO`, V226). Una escala guardada con la forma
 * anterior (criterios por coma + un solo juego de niveles/rango) se lee como criterios
 * que copian ese juego, y al guardar queda con la forma nueva.
 */
export interface EscalaValoracion {
  id: number
  tipo: EscalaValoracionTipo
  criterios: EscalaCriterio[]
  /** Solo front (no viaja al backend): el período no tiene escala aplicable o no tiene
   *  niveles activos. Lo fija `EscalaValoracionSection`; `faltantesEscala` frena el guardado. */
  sinEscala?: boolean
}

/**
 * Definición de un instrumento de evaluación personalizado — alternativa a
 * `rubrica`, `listaCotejo` y `escalaValoracion` cuando
 * `instrumento === "Otro"`. Mismo criterio que esos tres: siempre presente
 * en el objeto (aunque venga vacío) para que el form no tenga que ramificar
 * por `undefined` al cambiar de instrumento.
 */
export interface InstrumentoPersonalizado {
  descripcion: string
  /** Valor corto ("Archivo", "Enlace", …); el label completo con ejemplos
   *  entre paréntesis vive en el `<Select>` del form. */
  tipoEvidenciaEsperada: string
  /** Mismas 3 opciones que `Actividad.instrumento` (menos "Otro": un
   *  instrumento personalizado no puede valorarse como "otro
   *  personalizado" de nuevo) — un instrumento a medida igual se valora
   *  siguiendo la lógica de uno de los tres estándar. */
  metodoValoracion: "Rúbrica" | "Lista de cotejo" | "Escala de valoración" | ""
  /** Pueden marcarse ambos, uno solo, o ninguno — son independientes entre
   *  sí. Elegir "Tipo de evidencia esperada" sí los toca una vez, prendiendo
   *  por defecto el que le corresponde (`TIPO_EVIDENCIA_CHECKBOX_DEFAULT` en
   *  `form-editar-actividad.tsx`, pedido de QA), pero sin apagar el otro ni
   *  seguir atado después: el docente puede desmarcar el que se prendió solo
   *  o marcar el que falta. */
  requiereArchivo: boolean
  requiereRespuestaTexto: boolean
}

export interface Unidad {
  id: number
  nombre: string
}

/**
 * Adaptación curricular aplicada a una actividad. Estructura de campos:
 * `tipo` y `aplicaA` son selects con `Seleccione` como placeholder;
 * `descripcion` es textarea con tope de 500 caracteres; `versionModificada`
 * es uno de cuatro valores ("no", "archivo", "enlace", "biblioteca") y
 * define qué campo auxiliar se muestra abajo:
 * - "no" → no muestra nada.
 * - "archivo" → `versionModificadaRef` carga el archivo local.
 * - "enlace" → `versionModificadaRef` es la URL.
 * - "biblioteca" → `versionModificadaRef` es el id de la plantilla elegida.
 *
 * `estudiantesIds` solo aplica cuando `aplicaA === "Estudiantes
 * específicos"`: ids del grupo de la actividad (mismos `Estudiante.id`
 * que devuelve `useCalificacionesQuery`) que reciben la adaptación. Con
 * "A todo el grupo" queda vacío — no hace falta elegir a nadie.
 */
/**
 * Un archivo de la plantilla en modo "archivo" (hasta 3 por adaptación,
 * `TACTIVIDAD_ADAPTACION_ARCHIVO` — sso V496.1/.2). `fkTarchivo` identifica
 * uno YA GUARDADO; uno recién elegido en el picker todavía no lo tiene y en
 * cambio trae `blobUrl` (un `blob:` URL local, se sube al guardar — mismo
 * patrón que `Recurso.archivoId`/`versionModificadaRef`: evita guardar el
 * `File` crudo en el estado del form, que no es serializable para el borrador
 * de `actividad-form-draft.ts`).
 */
export interface AdaptacionArchivo {
  fkTarchivo?: number
  /** Nombre con extensión — el backend infiere el `Content-Type` real por
   *  acá, no por el `Content-Type` del multipart (ver `subirArchivoAdaptacion`). */
  nombre: string
  blobUrl?: string
}

/** Registro de aplicación de una adaptación a un estudiante (Sección 6.1); solo lectura en el formulario. */
export interface RegistroAplicacion {
  /** `PK_TMATRICULA`. */
  matriculaId: number
  /** Nombre de `APLICACION_ADAPTACION` (Aplicada, Parcialmente aplicada, No aplicada). */
  estado: string
  /** `yyyy-MM-dd`. */
  fecha: string | null
  observacion: string | null
}

export interface Adaptacion {
  /** `PK_TACTIVIDAD_ADAPTACION` de la ya guardada: el `PUT` lo exige para conservarla (sin él se crea otra). */
  pk?: number
  /** Con registro de aplicación no se puede quitar la adaptación ni al estudiante (BL6.4). */
  registrosAplicacion?: RegistroAplicacion[]
  /** Ajustes del PIAR que aplica (Regla 29), la lista completa; sin definir = se conservan los guardados. */
  piarAjusteIds?: number[]
  tipo: string
  /**
   * Justificación libre, obligatoria cuando `tipo === "Otro"` (sso V496.1,
   * `TACTIVIDAD_ADAPTACION.ESPECIFICACION_TIPO` / JSON `especificacionTipo`
   * — el nombre no es "tipoOtro", el validador del backend
   * (`fn_actividad_validar_adaptaciones`) rechaza esa clave) — máx. 150
   * caracteres, ningún otro valor del catálogo la usa.
   */
  especificacionTipo: string
  descripcion: string
  versionModificada: "no" | "archivo" | "enlace" | "biblioteca" | ""
  versionModificadaRef: string
  /**
   * Rótulo que el docente le da a la plantilla (archivo o enlace) para
   * reconocerla después en la Biblioteca institucional (sso V496.1,
   * `TACTIVIDAD_ADAPTACION.NOMBRE_PLANTILLA`) — máx. 100 caracteres,
   * obligatorio con `versionModificada` en `"archivo"`/`"enlace"`. No
   * aplica a `"biblioteca"`: ahí se reusa el nombre que ya tiene la
   * plantilla elegida.
   */
  nombrePlantilla: string
  aplicaA: string
  estudiantesIds: number[]
  /** Con el instrumento Cuestionario en línea sustituye a `versionModificada`; no viaja en el PUT de adaptaciones. */
  cuestionario?: AdaptacionCuestionarioBorrador
  /** Los estudiantes de la fila tenían adaptaciones del cuestionario distintas: al editarla se igualan. */
  cuestionarioDivergente?: boolean
  /**
   * Archivos de la plantilla en modo "archivo" — hasta 3
   * (`fn_actividad_validar_adaptaciones` rechaza un cuarto). Vacío en los
   * demás modos.
   */
  archivos: AdaptacionArchivo[]
  /**
   * `PK_TARCHIVO` elegido del modo "biblioteca" (`AdaptacionBibliotecaField`)
   * — referencia un archivo YA existente (de otra actividad), no uno que se
   * suba acá, así que es una sola referencia y no un array como `archivos`.
   */
  archivoId?: number
  archivoNombre?: string
}

export interface Actividad {
  id: number
  /**
   * Versión del servidor (`TACTIVIDAD.VERSION`, sube con cada UPDATE). La
   * edición encolada la manda como `BASE_VERSION`: si cambió, 409
   * `OFFLINE_CONFLICT`. `null`/ausente en listados y en el mock viejo.
   */
  version?: number | null
  nombre: string
  /** Descripción libre (máx. 500), viaja como `DESCRIPCION`. */
  descripcion?: string
  tipo: ActividadTipo
  /**
   * Si la actividad es una recuperación (repetición de una evaluación
   * sumativa previa). Solo tiene sentido —y solo se muestra en el
   * form, arriba de todo— cuando `esEvaluativa` es `true`: una
   * actividad formativa no se "recupera", no pondera nota.
   */
  esRecuperacion: boolean
  unidad: Unidad
  /**
   * Ids de las evidencias (nivel 2 del referente curricular de la unidad,
   * `useUnidadReferenteQuery`) marcadas para esta actividad — solo tiene
   * sentido con `unidad.id !== 0`: una actividad huérfana no tiene de
   * dónde sacarlas. Se mandan en `POST /planeador/actividades` como
   * `EVIDENCIAS: [ids]` (colección Postman
   * `planeador-flujo-unidad-actividad`, paso 7) y en `PUT .../actividades/:id`
   * como reemplazo completo (`update-actividad.ts`, sso V492) — el checklist
   * del form permite tildar y destildar tanto al crear como al editar.
   * `POST .../actividades/:id/evidencias` (`agregar-evidencia-actividad.ts`)
   * sigue existiendo aparte, para el guardado inmediato del panel de
   * detalle de solo lectura (`DetailSections`), que ahí solo puede agregar.
   */
  evidenciasIds: number[]
  /**
   * Ids de criterios de la RÚBRICA DE LA UNIDAD (`UnidadTematica.criterios`,
   * `TCRITERIO_UNIDAD` — no la rúbrica propia de la actividad, `rubrica`)
   * marcados para relacionar con esta actividad — solo tiene sentido con
   * `unidad.id !== 0`. Igual que `evidenciasIds`: viaja como reemplazo
   * completo en `PUT .../actividades/:id` (`update-actividad.ts`), y el
   * checklist del form permite tildar y destildar tanto al crear como al
   * editar. `POST .../actividades/:id/criterios`
   * (`agregar-criterio-unidad-actividad.ts`) sigue existiendo aparte, para
   * el guardado inmediato del panel de detalle de solo lectura.
   */
  criteriosUnidadIds: number[]
  asignatura: string
  grado: string
  grupo: string
  /**
   * Etiqueta grado+grupo ya compuesta por el backend (`grado_grupo` real,
   * confirmado — colección Postman `planeador-delta-cambios`, punto 3): NO
   * es `grado + " " + grupo`, porque conviven dos convenciones de
   * `TGRUPO.NOMBRE` (el nombre ya trae el grado pegado, `"803M"`, o es solo
   * el consecutivo, `"01"`, con el código de grado a veces negativo en
   * Preescolar). Reemplaza al `pk_tactividad` que se mostraba antes por
   * error en la celda del calendario (`planeador-month-grid.tsx`).
   * `undefined` en el mock y en filas reales de antes de este cambio.
   */
  gradoGrupo?: string
  /** `PK_TASIGNATURA`/`PK_TGRADO`/`PK_TGRUPO` reales. El detalle real
   *  (`fn_actividad_buscar_por_pk`, sso V452) ya los manda
   *  (`fk_tasignatura`/`fk_tgrado`/`fk_tgrupo`) — quedan `undefined` solo
   *  contra el mock viejo, contra el resumen de "mis actividades"
   *  (`fn_actividad_listar_docente` no expone `fk_tgrupo`/`fk_tasignatura`
   *  al resumen, ver `toActividadResumen`) o cuando el docente ELIGE en los
   *  `<Select>` de "Grado / Grupo" y "Asignatura" de una actividad nueva
   *  (`useDocenteGruposQuery`/`useDocenteGradoAsignaturaQuery`, ver
   *  `AsignaturaGradoSection`). Si quedan `undefined` al editar,
   *  `update-actividad.ts` no manda `FK_TGRUPO`/`FK_TASIGNATURA` — el PUT
   *  real es parcial. */
  asignaturaId?: number
  gradoId?: number
  grupoId?: number
  /** Cómo se llama "la actividad" para su grado/asignatura ("Actividad"/
   *  "Experiencia"/"Proyecto"…, Regla 13, sso V481/V452/V511) — nunca
   *  hardcodear el literal "Actividad" en pantallas que ya tienen la
   *  actividad cargada. `undefined` solo contra el mock viejo. */
  rotuloEjecucion?: string
  /** Docente dueño (`fk_tfuncionario_docente`/`docente_nombre`/`es_propia`
   *  del listado). Solo llegan cuando un Super Admin o Coordinador mira el
   *  planeador de otro docente o el de toda su sede: opcionales para que
   *  una respuesta sin esas columnas no rompa nada. `esPropia === false`
   *  marca la fila como ajena (solo lectura); `undefined` = no se sabe y
   *  decide el backend al guardar. */
  docenteId?: number
  docenteNombre?: string
  esPropia?: boolean
  /** Motivo por el que ya no se puede editar (Regla 37, sso V553:
   *  `motivo_no_editable`), o `undefined` si se puede. Ver
   *  `lib/actividad-editable.ts`. */
  motivoNoEditable?: string
  /** Reglas 38/39: tiene resultados registrados (sso `tiene_resultados`); no
   *  se elimina. `undefined` = el backend no lo dijo. Ver `lib/actividad-editable.ts`. */
  tieneResultados?: boolean
  /** Refuerzo que depende de esta actividad (A.2.ACT.6); solo en el detalle. */
  refuerzo?: { id: number; titulo: string }
  /** `yyyy-MM-dd`: solo si el cierre ya pasó (A.2.ACT.7). */
  fechaCierrePrevista?: string
  adaptacionesPendientesCierre?: { estudiante: string; tipo: string; estado: string }[]
  /** Tipo de actividad del listado ("Taller", "Tarea"…); `undefined` fuera de él. */
  tipoActividadNombre?: string
  /** Grupos con réplica activa ("6°B y 6°C"); `null`/`undefined` si no tiene. */
  replicadaEn?: string
  /** Menú de la fila: lo que decide el backend ('S'); `undefined` = no lo dijo. */
  puedeModificar?: boolean
  puedeEliminar?: boolean
  puedeReplicar?: boolean
  puedeRegistrar?: boolean
  /**
   * `PK_TMATRICULA` (no `Estudiante.id`/`PK_TESTUDIANTE`) de los
   * estudiantes elegidos a mano en "Estudiantes" — mutuamente excluyente
   * con `asignarTodoElGrupo` (ver ese campo). `fn_actividad_crear`/
   * `_actualizar` (V224) ya aceptan este array en `FK_TMATRICULAS`; el
   * padrón para elegirlos sale de `useActividadMatriculasGrupoQuery`.
   * Vacío mientras no se elige nadie a mano (`asignarTodoElGrupo` manda en
   * ese caso). Al editar una actividad existente, `use-actividad-detalle-
   * query.ts` la rellena con `row.estudiantes[].pkTmatricula` (V452,
   * confirmado real) — ya no arranca vacía asumiendo "todo el grupo".
   */
  matriculasIds: number[]
  /**
   * `true` (default) = `ASIGNAR_TODO_EL_GRUPO`, todas las matrículas
   * activas del grupo; `false` = solo `matriculasIds`. Es el comportamiento
   * de siempre (antes de que existiera "Estudiantes" en el form, toda
   * actividad nueva se asignaba a todo el grupo) hasta que el docente elige
   * al menos un estudiante puntual.
   */
  asignarTodoElGrupo: boolean
  /** `yyyy-MM-dd`. */
  fechaInicio: string
  /** `yyyy-MM-dd`. */
  fechaCierre: string
  status: ActividadStatus
  /** Estado derivado del backend (`PENDIENTE_POR_EVALUAR`, `PROGRAMADA`…) tal cual: `status` lo
   *  agrupa. Solo viene del listado; lo usa el filtro por estado sin conexión. */
  estadoDerivado?: string
  /** Estudiantes ya evaluados en la actividad. */
  evaluados: number
  /** Total de estudiantes del grupo al que se asignó la actividad. */
  totalEstudiantes: number
  materiales: string
  recursos: Recurso[]
  /** Cantidad de minutos. `ProgramacionActividad.duracionEstimada.unidad`
   *  (`"BLOQUES"`) es la unidad de los TOPES de validación de ese otro
   *  endpoint, no la de este campo — no se usa para el label. Solo dígitos,
   *  sin la unidad. */
  duracionEstimada: string
  /**
   * Semana del cronograma en la que corre la actividad. Es `string` y no
   * `number` porque el calendario institucional no siempre es "una sola
   * semana" — una actividad puede cubrir un rango (`"10-12"`). El form
   * restringe la entrada a un número o ese rango simple (ver
   * `toDigitsOrRangeInput` en `text-input.ts`); el backend real lo
   * validará contra el cronograma del periodo cuando exista el endpoint
   * de update.
   */
  semana: string
  modalidad: Modalidad
  /** `FK_TLV_UNIDAD_DURACION` (lista `listas.unidadesDuracion`); sin elegir = la que dicta la configuración. */
  unidadDuracionId?: number
  /** `FK_TLV_ESPACIO_INTERACCION` (lista `listas.espaciosInteraccion`); sin elegir = Sin espacio. */
  espacioInteraccionId?: number
  /** `VALOR` del espacio elegido (lo fija el formulario): con INTERNO la lista de herramientas viaja aunque quede vacía. */
  espacioInteraccionValor?: string
  /** `URL_ESPACIO_EXTERNO`: solo con Enlace externo. */
  urlEspacioExterno?: string
  /** `HERRAMIENTAS_ESPACIO` (valores de `listas.herramientasEspacio`): solo con Espacio interno. */
  herramientasEspacio?: string[]
  /** FRM.6a: el espacio de interacción ya tiene participaciones o contenido; el back no deja cambiarlo. */
  espacioTieneContenido?: boolean
  /** FRM.7: matrículas asignadas con registro de aplicación de una adaptación (no se pueden quitar). */
  matriculasConRegistroAplicacion?: { matriculaId: number; nombre: string }[]
  /** `pk_tactividad_estudiante` por matrícula: la adaptación del cuestionario se guarda por estudiante de la actividad. */
  estudiantesAsignados?: { matriculaId: number; pkTactividadEstudiante: number }[]
  /** Si la actividad es sumativa (pondera/suma a la nota final) o no. */
  esEvaluativa: boolean
  esFormativa?: boolean
  instrumento: string
  /** Peso de la actividad en la nota final (0-100). Solo aplica —y solo se
   *  muestra en el form— cuando `esEvaluativa` es `true` Y la unidad calcula
   *  por "Ponderado": con "Promedio simple"/"Suma de puntos" este campo no
   *  se pide (ver `notaMaxima` para el caso de Sumatoria). */
  ponderacion: number
  /**
   * Puntaje máximo de la actividad, cuando la unidad calcula por "Suma de
   * puntos" (Sumatoria) — ahí no se reparte un %, se captura el puntaje y
   * el sistema calcula la ponderación resultante (`NOTA_MAXIMA` real, ver
   * `ActividadDetalleRow` en `use-actividad-detalle-query.ts`). Alternativa
   * a `ponderacion` (que es el campo de "Ponderado"), no coexisten: solo
   * una de las dos se pide según `metodoCalculo` de la unidad elegida.
   * `undefined` cuando no aplica, para no mandar un 0 con significado.
   */
  notaMaxima?: number
  generaEvidencias: boolean
  tipoEvidencia: string
  requiereValidacion: boolean
  observaciones: string
  contenidos: string[]
  objetivos: string[]
  descripcionUnidad: string[]
  rubrica: Rubrica
  /**
   * Lista de cotejo — alternativa a la rúbrica cuando
   * `instrumento === "Lista de cotejo"`. Es un field opcional del form
   * porque solo se renderiza la sección correspondiente si el usuario
   * eligió ese instrumento (el otro instrumento, "Rúbrica", consume
   * `rubrica`). El backend real lo devolverá solo si aplica; mientras
   * tanto el mock lo trae poblado para todas las actividades para que
   * la lista siempre exista en memoria y se pueda pasar a edición.
   */
  listaCotejo: ListaCotejo
  /**
   * Escala de valoración cualitativa — alternativa a `rubrica` y a
   * `listaCotejo` cuando `instrumento === "Escala de valoración"`.
   * Mismo criterio que los otros dos: siempre presente en el objeto
   * (aunque venga vacía) para que el form no tenga que ramificar por
   * `undefined` al cambiar de instrumento.
   */
  escalaValoracion: EscalaValoracion
  /**
   * Instrumento personalizado — alternativa a `rubrica`, `listaCotejo` y
   * `escalaValoracion` cuando `instrumento === "Otro"`. Mismo criterio que
   * los otros tres: siempre presente en el objeto, aunque venga vacío.
   */
  instrumentoPersonalizado: InstrumentoPersonalizado
  /** Definición del cuestionario en línea; `undefined` hasta que se elige ese instrumento (se guarda en su propio PUT). */
  cuestionario?: CuestionarioBorrador
  /** Adaptaciones curriculares aplicadas a la actividad (lista editable). */
  adaptaciones: Adaptacion[]
  /**
   * "Pintado dinámico" que ya trae el detalle real (`GET .../actividades/:id`,
   * el mismo bloque de `GET .../configuracion`, colección Postman 4.3/5.1):
   * qué campos mostrar/exigir, con el MOTIVO de cada decisión — el backend
   * ya resolvió TODAS las reglas de negocio (huérfana sin unidad, unidad
   * con referente FORMATIVO, etc.), así que el front no debe re-adivinarlas
   * armando su propia lógica a partir de grado/asignatura. Solo presente en
   * el backend real; `undefined` en mock/una actividad recién creada.
   */
  camposDisponibles?: {
    criterio: { visible: boolean; requerido: boolean; motivo: string }
    evaluacion: {
      visible: boolean
      requerido: boolean
      motivo: string
      instrumentosPermitidos: InstrumentoPermitido[]
    }
    ponderacion: {
      visible: boolean
      requerido: boolean
      motivo: string
      modo: string | null
      /** Peso que dejan las demás actividades de la unidad; `null` sin unidad. */
      pesoDisponible?: number | null
    }
    /**
     * La sección "Es una recuperación" del formulario — depende de DOS
     * gates: referente EVALUATIVO y `ES_EVALUATIVA <> 'N'` (una actividad de
     * recuperación debe ser evaluativa, `fn_actividad_recuperacion_
     * campos_disponibles`, V214.2/V440). `catalogos` va como
     * `{pk, valor, nombre}`: se decide por `valor` (`ACTIVIDAD`/
     * `NOTA_FINAL`, `PONDERADO`/…), los `pk` de `TLISTA_VALOR` no son
     * estables entre entornos. `reglas` expone las condicionales que valida
     * `fn_actividad_recuperacion_configurar` para no descubrirlas a base de
     * 400: actividad a recuperar obligatoria sii `destino = ACTIVIDAD`,
     * `valorPonderacion` obligatorio y 0-100 sii `tipoCalculo = PONDERADO`.
     */
    recuperacion: {
      visible: boolean
      requerido: boolean
      motivo: string
      catalogos: {
        destino: ListaValorOption[]
        tipoAplicacion: ListaValorOption[]
        tipoCalculo: ListaValorOption[]
      }
      reglas: {
        actividadRecuperarRequeridaSi: string
        valorPonderacionRequeridoSi: string
        valorPonderacionRango: { min: number; max: number }
      }
      /**
       * Solo llega con `?RECUPERAR=S` — la lista de "¿Qué desea recuperar?"
       * YA filtrada por el backend (sumativa, no es ella misma una
       * recuperación, activa, sin otra recuperación activa apuntándole).
       * `null` en cualquier otra consulta (sin `RECUPERAR=S`), no `[]`: así
       * se distingue "no se pidió" de "no hay ninguna recuperable".
       */
      actividadesRecuperables: ActividadRecuperable[] | null
    } & Partial<RecuperacionEstudiantesConfig>
    /** FRM.10: presente cuando el referente de la unidad quedó inactivo. */
    referente?: ReferenteAviso | null
    origenReplica?: Actividad["origenReplica"]
    replicas?: ReplicaActividad[]
  }
  /**
   * Config de "Es una recuperación" — solo aplica con `esRecuperacion:
   * true`. Se manda como `RECUPERACION` JSONB al crear/editar
   * (`fn_actividad_recuperacion_configurar`); `destino/actividadId` son
   * obligatorios juntos (`destino: "ACTIVIDAD"` exige `actividadId`),
   * `tipoCalculo: "PONDERADO"` exige `valorPonderacion` (0-100).
   */
  recuperacionDestino: string
  recuperacionActividadId: number | undefined
  recuperacionTipoAplicacion: string
  recuperacionTipoCalculo: string
  recuperacionValorPonderacion: number | undefined
  /** Nivelación de período: `PK_TPERIODO_EVALUACION` a nivelar (`periodosNivelables`). */
  recuperacionPeriodoNivelarId?: number
  /**
   * Regla 112: grupos adicionales del mismo grado; cada uno se envía como réplica en
   * `FK_TGRUPOS_REPLICAS` del POST. `grupoId` es el grupo principal. Solo en el alta.
   */
  gruposReplicasIds?: number[]
  /** Listado: modalidad de la recuperación y por qué no se puede eliminar. */
  modalidadRecuperacion?: string
  motivoNoEliminar?: string
  /** Estudiantes que quedan en las réplicas; sin definir, todos los de cada grupo. Solo en el alta. */
  matriculasReplicasIds?: number[]
  /** FRM.8: `APLICAR_REPLICAS` del PUT (réplicas sin resultados). */
  aplicarReplicas?: boolean
  /** FRM.8: `INCLUIR_FECHAS` del PUT; solo con `aplicarReplicas`. */
  incluirFechas?: boolean
  /** Regla 112: de dónde viene la actividad si es una réplica. */
  origenReplica?: { pkTactividad: number; fkTgrupo: number; grupo: string } | null
  /** Regla 112: familia de réplicas (sin la consultada). */
  replicas?: ReplicaActividad[]
  /** FRM.10: el referente de la unidad está inactivo. */
  referenteAviso?: ReferenteAviso | null
}

/** Una réplica de la actividad en `GET .../:ID` (`campos_disponibles.replicas`). */
export interface ReplicaActividad {
  pkTactividad: number
  fkTgrupo: number
  grupo: string
  esOrigen: boolean
  conResultados: boolean
}

/** Resultado por réplica del `PUT` (`replicas[]`, FRM.9). */
export interface ResultadoReplica {
  pkTactividad: number
  fkTgrupo: number
  grupo: string
  aplicada: boolean
  motivo: string | null
}

/** FRM.10: `campos_disponibles.referente` cuando el referente quedó inactivo. */
export interface ReferenteAviso {
  inactivo: boolean
  referente?: string
  referenteVigente?: { pk: number; nombre: string } | null
  aviso?: string
  unidades?: { pk: number; nombre: string }[]
}

/** `{pk, valor, nombre}` — mismo shape que `instrumentosPermitidos`: se
 *  decide por `valor` (código estable de `TLISTA_VALOR`), `nombre` es solo
 *  para mostrar. */
export interface ListaValorOption {
  pk: number
  valor: string
  nombre: string
}

/** Sub-opción de un instrumento permitido (p. ej. el `tipoEscala` que admite
 *  ese `ESCALA_VALORACION` puntual) — mismo shape que `ListaValorOption`. */
/** Nivel de la escala institucional en la precarga (Regla 40, `fn_actividad_escala_precarga_interno`). */
export interface EscalaPrecargaNivelRaw {
  fkTescalaValoracion: number
  orden: number | null
  codigo: string | null
  etiqueta: string
  descriptor: string | null
  tipoValoracion?: string | null
  limiteInferior?: number | null
  limiteSuperior?: number | null
  puntaje: number | null
}

/**
 * `precarga` de una variante de `ESCALA_VALORACION` (Regla 40, V458/V496.2): valores
 * iniciales que el front COPIA al formulario, no un límite. CUALITATIVA trae `niveles`;
 * NUMERICA trae `valorMinimo`/`valorMaximo`. `null` = sin escala aplicable (form vacío).
 */
export interface EscalaVariantePrecargaRaw {
  niveles?: EscalaPrecargaNivelRaw[]
  valorMinimo?: number | null
  valorMaximo?: number | null
}

export interface InstrumentoPermitidoVariante {
  pk: number
  /** `CUALITATIVA` | `NUMERICA` (el referente decide cuáles llegan por `tipoEvaluacion`). */
  valor: string
  nombre: string
  /** Ausente en respuestas anteriores a la Regla 40: el form cae a `GET escala-precarga`. */
  precarga?: EscalaVariantePrecargaRaw | null
}

export interface InstrumentoPermitidoCampoCatalogo {
  motivo: string
  requerido: boolean
  catalogo: ListaValorOption[]
}

/** Igual que `InstrumentoPermitidoCampoCatalogo`, pero cada opción del
 *  catálogo puede traer sus propias `variantes` (confirmado real:
 *  `metodoValoracion.catalogo[].variantes` — p. ej. `ESCALA_VALORACION`
 *  solo admite `NUMERICA` para un referente CUANTITATIVA). */
export interface InstrumentoPermitidoCampoMetodoValoracion {
  motivo: string
  requerido: boolean
  catalogo: (ListaValorOption & { variantes?: InstrumentoPermitidoVariante[] })[]
}

export interface InstrumentoPermitidoCampoTexto {
  campo: string
  motivo: string
  maxLength: number
  requerido: boolean
}

export interface InstrumentoPermitidoCampoBooleano {
  campo: string
  motivo: string
  default: "S" | "N"
  valores: ("S" | "N")[]
  requerido: boolean
}

export interface InstrumentoPermitidoCampoDefinicion {
  motivo: string
  requerido: boolean
  /** Forma esperada de `definicion` según el `metodoValoracion` elegido —
   *  claves `RUBRICA`/`LISTA_COTEJO`/`ESCALA_VALORACION`, valor: descripción
   *  de la forma (no un schema ejecutable, solo texto informativo). */
  formaPorMetodo: Record<string, string>
}

/**
 * Ficha dinámica del instrumento "Otro (personalizado)" (`valor: "OTRO"`,
 * confirmado real contra `GET /planeador/actividades/configuracion`) — los
 * demás instrumentos (Rúbrica/Lista de cotejo/Escala de valoración) no
 * tienen ficha propia, por eso `InstrumentoPermitido.campos` es `null` en
 * esos casos.
 */
export interface InstrumentoPermitidoCampos {
  tipoEvidencia: InstrumentoPermitidoCampoCatalogo
  metodoValoracion: InstrumentoPermitidoCampoMetodoValoracion
  definicion: InstrumentoPermitidoCampoDefinicion
  requiereArchivo: InstrumentoPermitidoCampoBooleano
  requiereTexto: InstrumentoPermitidoCampoBooleano
  descripcionInstrumento: InstrumentoPermitidoCampoTexto
}

/**
 * Una fila de `campos_disponibles.evaluacion.instrumentosPermitidos`
 * (confirmado real): YA NO es un array de strings — es un array de estos
 * objetos. Se decide por `valor` (código estable de `TLISTA_VALOR`,
 * "RUBRICA"/"LISTA_COTEJO"/"ESCALA_VALORACION"/"OTRO"), no por `etiqueta`/
 * `nombre` (ver `instrumentoPermitidoLabel`).
 */
export interface InstrumentoPermitido {
  pk: number
  valor: string
  nombre: string
  etiqueta: string
  variantes: InstrumentoPermitidoVariante[]
  campos: InstrumentoPermitidoCampos | null
}

/** Período que se puede nivelar (`periodosNivelables`, Reglas 88 y 91). */
export interface PeriodoNivelable {
  pk: number
  nombre: string
  fechaInicio: string | null
  fechaFin: string | null
  conDefinitiva: boolean
  sinCalificar: boolean
  definitivasGuardadas: boolean
  pendientes: boolean
}

/** Recuperación en curso que deshabilita a un estudiante (Regla 97). */
export interface RecuperacionEnCurso {
  pkActividad: number
  etiqueta: string
}

/** Candidato de la Nivelación de período (`candidatosNivelacion`). Nunca viene seleccionado. */
export interface CandidatoNivelacion {
  pkTmatricula: number
  estudiante: string
  notaPeriodo: number | null
  indicador: "Debe nivelar" | "No requiere"
  debeNivelar: boolean
  habilitado: boolean
  enOtraRecuperacion: RecuperacionEnCurso | null
  motivoDeshabilitado: string | null
}

/** Candidato de la Habilitación/Nivelación de nota final (`candidatosHabilitacion`). */
export interface CandidatoHabilitacion {
  pkTmatricula: number
  estudiante: string
  notaFinal: number | null
  indicador: "Debe nivelar" | "No requiere"
  debeNivelar: boolean
  reprobadaPorInasistencia: boolean
  habilitado: boolean
  recuperacionEnCurso: RecuperacionEnCurso | null
  motivoDeshabilitado: string | null
}

/** Estudiante de la actividad original de un Refuerzo (`origen.estudiantes`). */
export interface EstudianteOrigenRefuerzo {
  pkTmatricula: number
  estudiante: string
  resultado: "Aprobatoria" | "No aprobatoria" | null
  asignadoEnOriginal: boolean
  seleccionado: boolean
  habilitado: boolean
  recuperacionEnCurso: RecuperacionEnCurso | null
  motivoDeshabilitado: string | null
}

/** Modo de cálculo de los Criterios de evaluación (Reglas 32 y 33). */
export interface ModoCalculoRecuperacion {
  modo: string | null
  modoNombre: string | null
  porcentajeRecuperacion: number | null
  notaMaxima: number | null
}

/** Origen de un Refuerzo (`origen`): contexto heredado y roster. */
export interface OrigenRefuerzo {
  pkActividad: number
  tituloBase: string
  tituloSugerido: string
  fkTgrado: number
  grado: string
  fkTgrupo: number | null
  grupo: string | null
  fkTasignatura: number
  asignatura: string
  fkTunidad: number | null
  unidad: string | null
  camposHeredados: string[]
  estudiantes: EstudianteOrigenRefuerzo[]
}

/** Lo que el Bloque 0 trae de `GET /planeador/actividades/configuracion?RECUPERAR=S`. */
export interface RecuperacionEstudiantesConfig {
  periodosNivelables: PeriodoNivelable[]
  candidatosNivelacion: CandidatoNivelacion[]
  candidatosHabilitacion: CandidatoHabilitacion[]
  /** Regla 65: fuera de la ventana no se crean Habilitaciones. */
  ventanaHabilitacion?: { abierta: boolean; motivo: string | null } | null
  modoCalculo: ModoCalculoRecuperacion | null
  estudiantesPiar: { pkTmatricula: number; estudiante: string }[]
  origen: OrigenRefuerzo | null
}

/** Una fila de `campos_disponibles.recuperacion.actividadesRecuperables`
 *  (guía `planeador-recuperacion-actividad`, paso 2). */
export interface ActividadRecuperable {
  pk: number
  titulo: string
  fkTgrupo: number
  fkTunidad: number | null
  unidad: string | null
  fechaInicio: string
  fechaCierre: string
  estudiantesAsignados: number
}

/**
 * Placeholder cuando la respuesta todavía no trae el bloque `recuperacion`
 * de `campos_disponibles` (endpoint viejo, o mock sin el campo) — oculto y
 * sin catálogos, en vez de reventar por un `undefined`.
 */
export function defaultRecuperacionCampoDisponible(): NonNullable<
  Actividad["camposDisponibles"]
>["recuperacion"] {
  return {
    visible: false,
    requerido: false,
    motivo: "",
    catalogos: { destino: [], tipoAplicacion: [], tipoCalculo: [] },
    reglas: {
      actividadRecuperarRequeridaSi: "destino = ACTIVIDAD",
      valorPonderacionRequeridoSi: "tipoCalculo = PONDERADO",
      valorPonderacionRango: { min: 0, max: 100 },
    },
    actividadesRecuperables: null,
  }
}

/**
 * Forma del sobre que devuelve `QueryPathController`. Hoy no se pagina — el
 * repositorio mock devuelve la lista entera — pero el tipo queda listo para
 * cuando llegue la paginación real del backend.
 */
export interface ActividadQueryResponse {
  rows: Actividad[]
  pageCount: number
  totalCount: number
}

/**
 * Formatos de exportación soportados por el endpoint. La etiqueta legible
 * se resuelve en el cliente desde `EXPORT_FORMAT_LABELS`, igual que en el
 * módulo de Cobertura.
 */
export type ExportFormat = "excel" | "pdf"

/**
 * Sobre genérico de las mutaciones que no devuelven un recurso sino un
 * resultado de operación (`export`, `delete`). El frontend decide qué
 * tostar leyendo `status` y `message`, así un mismo handler sirve para
 * las dos variantes (general y por id).
 */
export interface ExportResult {
  status: "ok" | "error"
  message: string
}

export const EXPORT_FORMAT_LABELS: Record<ExportFormat, string> = {
  excel: "Excel",
  pdf: "PDF",
}
