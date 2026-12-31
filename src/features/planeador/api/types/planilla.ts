/**
 * Modelo de datos real de la "Planilla de calificación" — confirmado contra
 * el backend real, no el hack de derivar columnas/celdas filtrando
 * `Actividad[]` en el cliente (ver
 * `planeador-planilla-flujo-completo.postman_collection.json`). Cada tipo
 * de acá calca el contrato de un endpoint puntual.
 */

import type { EstadoResultado } from "@/features/planeador/api/types/calificacion"

/** Una columna de la grilla = una actividad del (grado, grupo, asignatura)
 *  filtrado — `GET /planeador/planilla/columnas`. */
export interface PlanillaColumna {
  ordenColumna: number
  pkTactividad: number
  titulo: string
  fkTunidad: number | null
  unidad: string | null
  instrumento: InstrumentoTipo | null
  instrumentoNombre: string | null
  ponderacion: number | null
  notaMaxima: number | null
  esEvaluativa: boolean
  esFormativa: boolean
  metodoValoracion: string | null
  /** `yyyy-MM-dd`. */
  fechaInicio: string
  /** `yyyy-MM-dd`. */
  fechaCierre: string
  estudiantesAsignados: number
  estudiantesCalificados: number
}

/** Solo `"NO_CALIFICABLE"` y `"SIN_CALIFICAR"` están confirmados contra el
 *  backend real — el resto de valores posibles (una vez calificada) no se
 *  documentaron todavía, así que se acepta cualquier string. */
export type EstadoCelda = "NO_CALIFICABLE" | "SIN_CALIFICAR" | (string & {})

/** Una celda (estudiante × actividad) de `GET /planeador/planilla/calificaciones`.
 *  El backend ya la devuelve en camelCase (a diferencia del resto del sobre,
 *  que es snake_case) — confirmado contra la respuesta real. */
/** Imagen adjunta a la observación de un estudiante (`TACTIVIDAD_SOPORTE`).
 *  El binario no viaja acá: `fkTarchivo` lo resuelve `ArchivoImage`. */
export interface CeldaEvidencia {
  pk: number
  fkTarchivo: number
  nombre: string | null
  fecha: string | null
}

export interface PlanillaCelda {
  ordenColumna: number
  pkTactividad: number
  pkTunidad: number | null
  pkTactividadEstudiante: number
  estado: EstadoCelda
  calificacion: number | null
  recuperacion: number | null
  definitiva: number | null
  nota: number | null
  /** Nota ya convertida a la escala real de calificación del período (la
   *  que se muestra en el boletín) — a diferencia de `calificacion`, que es
   *  el resultado crudo del instrumento (0-100). Es lo que debe pintar la
   *  celda, nunca `calificacion` sin convertir. */
  notaHomologada: number | null
  /** Desempeño de la nota ("Bajo", "Alto"…). */
  valoracion?: string | null
  /** Refuerzo aplicado (Reglas 70/71; sso V469.3): la original y la del refuerzo
   *  vigente, homologadas. Solo vienen cuando la actividad tiene un Refuerzo aplicado. */
  calificacionHomologada?: number | null
  recuperacionHomologada?: number | null
  /** Promedio de la unidad de esta actividad para el estudiante, con las notas que
   *  computan (ya con el refuerzo): se repite en cada celda de la unidad. */
  notaUnidadHomologada?: number | null
  calificable: "S" | "N" | null
  observacion: string | null
  /** Versión de la nota (sso V469.3/V496.7, `NONE` sin nota): CAS de la escritura offline. */
  version?: string | null
  /** `esFormativa`/`es_formativa` — si la unidad de esta actividad es
   *  formativa: decide si la celda abre calificación o solo observación.
   *  No confundir con `PlanillaColumna.esEvaluativa`, que es un flag manual
   *  de `TACTIVIDAD` con default `'S'`, no del referente de la unidad. */
  esFormativa: boolean
  /** `yyyy-MM-dd` — la fecha DENTRO de la ventana de la actividad en la que
   *  ESTE estudiante tiene asistencia válida (sin ella el gate de calificar
   *  responde 400, casi siempre, porque el endpoint cae a `CURRENT_DATE`
   *  si no se manda nada). Es la que hay que mandar como `BODY.FECHA` al
   *  calificar — nunca `PlanillaColumna.fechaInicio` ni "hoy". */
  fechaAsistencia: string | null
  /** `false` → la celda se pinta gris: no se puede calificar hasta que se
   *  registre asistencia. Es una foto del momento de la lectura. */
  tieneAsistencia: boolean
  /** Regla 62: No presentó / No asistió bloquean la nota, como en el Planeador. */
  estadoResultado?: EstadoResultado | null
  /** Regla 55: corrección pendiente de aprobación (la nota vigente no cambia). */
  solicitudPendiente?: boolean | null
  /** Nota propuesta en esa solicitud, en la escala de la asignatura. */
  notaPropuestaHomologada?: number | null
  /** Body de calificar de esa corrección (null si vino de un bloque). */
  calificacionPropuesta?: unknown
  evidencias: CeldaEvidencia[]
}

export interface PlanillaFila {
  pkTmatricula: number
  pkTestudiante: number
  nombreEstudiante: string
  definitivaProyectada: number | null
  /** `definitivaProyectada` ya convertida a la escala real del período — lo
   *  que debe pintar la fila, igual que `PlanillaCelda.notaHomologada`. */
  definitivaProyectadaHomologada: number | null
  definitivaRegistrada: number | null
  tendencia: number | null
  /** Nota máxima de la escala numérica (null si no es numérica). */
  notaMaxima: number | null
  /** Definitiva con las correcciones pendientes de aprobación (null si no hay). */
  definitivaPropuestaHomologada: number | null
  celdas: PlanillaCelda[]
}

/** Tipos de instrumento tal como los devuelve el backend real — distinto del
 *  string libre ("Rúbrica", "Lista de cotejo", …) que usa el resto del
 *  Planeador, pensado para el `<Select>` del form de alta, no para el
 *  contrato de calificación. */
export type InstrumentoTipo = "RUBRICA" | "LISTA_COTEJO" | "ESCALA_VALORACION" | "OTRO"

export interface InstrumentoNivel {
  pk: number
  etiqueta: string
  descripcion: string
  ponderacion: number
}

export interface InstrumentoCriterio {
  pk: number
  orden: number
  nombre: string
  descripcion: string
  niveles: InstrumentoNivel[]
}

export interface InstrumentoCotejoItem {
  pk: number
  orden: number
  descripcion: string
}

/** Un criterio de la escala por criterio (Reglas 40-42, `TACTIVIDAD_ESCALA_CRITERIO`):
 *  numérica con su propio rango, cualitativa con sus propios niveles. */
export interface InstrumentoEscalaCriterio {
  pk: number
  orden: number
  nombre: string
  valorMin: number | null
  valorMax: number | null
  interpretacion: string | null
  niveles: InstrumentoNivel[]
}

export interface InstrumentoEscala {
  pk: number
  /** Solo los niveles de una escala ANTERIOR (sin criterios): con `criterios`
   *  cada criterio trae los suyos. Ver `criteriosDeEscala`. */
  niveles: InstrumentoNivel[]
  /** Escala por criterio; `[]`/ausente en una escala anterior. */
  criterios?: InstrumentoEscalaCriterio[]
  /** El resto de los campos de una escala NUMÉRICA (`tipoEscala` — el ID
   *  numérico, no el código —, `tipoEscalaValor`, `valorMin`/`valorMax`,
   *  etc.) también vienen en la respuesta real, pero esta interfaz solo
   *  modela lo que necesita CALIFICAR (`pk`/`niveles`, usados con
   *  CUALITATIVA). El resto lo tipa aparte `RawEscala` en
   *  use-instrumento-actividad-form-query.ts, que sí los usa para
   *  precargar el form de edición. */
  tipoEscala?: number
  tipoEscalaValor?: "NUMERICA" | "CUALITATIVA"
  tipoEscalaNombre?: string | null
  criteriosGenerales?: string | null
  valorMin?: number | null
  valorMax?: number | null
  interpretacionRangos?: string | null
}

/**
 * `GET/PUT /planeador/actividades/:id/instrumento` — el instrumento de
 * evaluación de la ACTIVIDAD puntual, fuente real de los `pk` que exige
 * calificar (`pkCriterio`/`pkNivel`/`pkItem`).
 *
 * Es independiente de la rúbrica de la Unidad temática
 * (`/planeador/unidades/:id/criterios`): `tactividad_criterio_unidad` solo
 * traza la relación entre ambas, no es lo que se envía al calificar —
 * confirmado con pruebas reales contra el backend (mandar el criterio de la
 * unidad da 400). `definicion` cambia de forma según `instrumento`: array de
 * criterios con niveles (RUBRICA), array de ítems (LISTA_COTEJO) u objeto
 * `{pk, niveles}` (ESCALA_VALORACION) — no un array.
 */
export type InstrumentoActividad =
  | { instrumento: null; instrumentoNombre: null; definicion: null }
  | { instrumento: "RUBRICA"; instrumentoNombre: string | null; definicion: InstrumentoCriterio[] }
  | {
      instrumento: "LISTA_COTEJO"
      instrumentoNombre: string | null
      definicion: InstrumentoCotejoItem[]
    }
  | {
      instrumento: "ESCALA_VALORACION"
      instrumentoNombre: string | null
      definicion: InstrumentoEscala
    }
  | { instrumento: "OTRO"; instrumentoNombre: string | null; definicion: InstrumentoOtroDefinicion }

/**
 * `GET .../instrumento` para "Otro (personalizado)" — confirmado real
 * contra producción: `{pk, metodoValoracionValor:"ESCALA_VALORACION",
 * definicion:{pk,niveles:[],valorMax,valorMin,...}, tipoEvidencia, ...}`.
 * `definicion.definicion` es el MISMO objeto/array que trae el instrumento
 * DIRECTO equivalente (RUBRICA/LISTA_COTEJO/ESCALA_VALORACION) — el backend
 * (V240/V241) delega en fn_actividad_rubrica_definir/_cotejo_definir/
 * _escala_definir y fn_actividad_nota_calificar_rubrica/_cotejo/_escala
 * tal cual, así que calificar "Otro" con método configurado usa EXACTAMENTE
 * el mismo payload/UI que su instrumento equivalente — antes esto se
 * ignoraba (`definicion: unknown`) y "Otro" siempre caía a un campo
 * numérico plano, perdiendo la rúbrica/lista de cotejo/escala real
 * definida debajo.
 *
 * `metodoValoracionValor: null` es "Otro" sin método configurado (texto
 * libre real): ahí sí se sigue calificando con un porcentaje manual.
 */
export type InstrumentoOtroDefinicion =
  | { metodoValoracionValor: "RUBRICA"; definicion: InstrumentoCriterio[] }
  | { metodoValoracionValor: "LISTA_COTEJO"; definicion: InstrumentoCotejoItem[] }
  | { metodoValoracionValor: "ESCALA_VALORACION"; definicion: InstrumentoEscala }
  | { metodoValoracionValor: null; definicion: null }
