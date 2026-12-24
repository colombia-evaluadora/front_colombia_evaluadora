/**
 * Tipos de dominio de Evaluación del Desempeño (módulo D). Contrato: docs/evaluacion-desempeno/contrato-back.md.
 * Los valores de lista viajan por su código (TLISTA_VALOR.VALOR): las reglas se deciden por código, no por etiqueta.
 */
import type { CeldaReservada } from "@/features/evaluacion-desempeno/lib/consolidado"

/** `ED_TIPO_EVALUADO`. */
export type TipoEvaluado = "DOCENTE" | "DOCENTE_ORIENTADOR" | "COORDINADOR" | "RECTOR"
/** `ED_TIPO_COMPETENCIA`. */
export type TipoCompetencia = "FUNCIONAL" | "COMPORTAMENTAL"
/** `ED_TIPO_ETAPA`. */
export type TipoEtapa = "PLANEACION" | "SEGUIMIENTO" | "VALORACION_INTERMEDIA" | "VALORACION_FINAL" | "NOTIFICACION_RECURSOS"
export type EstadoProtocolo = "ACTIVO" | "INACTIVO"
export type EstadoCronograma = "BORRADOR" | "PUBLICADO"

/** Qué vistas y funciones tiene la persona en el módulo (`GET /contexto`). */
export interface ContextoDesempeno {
  nivel: "ESTABLECIMIENTO" | "TERRITORIAL"
  esEvaluador: boolean
  esApoyo: boolean
  esEvaluadorRectores: boolean
  esSuperiorJerarquico: boolean
  tieneEvaluacionPropia: boolean
  /** Edita la Configuración (Administrador territorial); los demás la consultan. */
  puedeConfigurar: boolean
  /**
   * Gestiona los ciclos: en el establecimiento abre, cierra y administra participantes; en el nivel territorial abre
   * el ciclo de rectores, asigna evaluadores y superiores y reabre ciclos (Administrador territorial).
   */
  puedeGestionarCiclos: boolean
  /** Consulta el Consolidado (D.4): el Administrador del establecimiento (el suyo) y los roles territoriales (su alcance). */
  puedeVerConsolidado: boolean
  establecimiento: { id: number; nombre: string; oficial: boolean } | null
}

export interface ProtocoloResumen {
  id: number
  nombre: string
  version: string
  actoAdopcion: string
  vigenteDesde: string
  usadoEnCiclos: number
  estado: EstadoProtocolo
  /** `false` si ya se usó en un ciclo: no se edita, se versiona o se inactiva (Regla 6). */
  puedeEditar: boolean
}

export interface Competencia {
  /** null mientras no se guarda. */
  id: number | null
  nombre: string
  tipo: TipoCompetencia
  aplicaA: TipoEvaluado[]
  /** Código de `ED_AREA_GESTION`; solo funcionales y puede ir vacía (Acompañamiento socioemocional). */
  areaGestion: string | null
  descriptor: string
  /** Peso relativo dentro de su tipo (el 70/30 entre tipos no se configura, Regla 5). */
  peso: number
}

export interface Protocolo extends ProtocoloResumen {
  competencias: Competencia[]
}

export interface ProtocolosParams {
  buscar: string
  estado: EstadoProtocolo | ""
  page: number
  pageSize: number
}

export interface Etapa {
  id: number | null
  tipo: TipoEtapa
  /** Obligatorio en Seguimiento y Valoración intermedia (3 a 60); nulo en las etapas únicas. */
  nombre: string | null
  inicio: string
  fin: string
  /** Solo en las valoraciones; los de las valoraciones suman 100 al publicar. */
  peso: number | null
}

export interface Cronograma {
  /** null si el año y calendario aún no tienen cronograma. */
  id: number | null
  anio: number
  calendario: string
  version: number
  estado: EstadoCronograma
  protocoloId: number | null
  etapas: Etapa[]
}

/** Registro único de la instalación (D.5.PAR.1). */
export interface Parametros {
  diasResolverRecursos: number
  diasDecidirImpedimento: number
  diasDecidirRecusacion: number
  plazoInterponerRecursos: number
  diasAbrirNotificacionElectronica: number
  diasFijacionEdicto: number
  diasRecordatorioRecurso: number
  grupoMinimoResultados: number
}

// --- Ciclos y participantes (D.1) ---------------------------------------------------------------------------

/** `ED_ESTADO_CICLO`. */
export type EstadoCiclo = "PROGRAMADO" | "ABIERTO" | "CERRADO"
/** `ED_ESTADO_ETAPA`. */
export type EstadoEtapa = "PROGRAMADA" | "EN_CURSO" | "TERMINADA"
/** `ED_ESTADO_EVALUACION`. Un participante del ciclo ES una evaluación: su estado es el de la evaluación. */
export type EstadoEvaluacion = "EN_SEGUIMIENTO" | "VALORADA" | "NOTIFICADA" | "EN_RECURSO" | "EN_FIRME" | "EXCLUIDA" | "ANULADA"
/** `ED_ALCANCE_APOYO`. */
export type AlcanceApoyo = "CICLO" | "EVALUACION" | "SEDE_JORNADA"

/** Sede y jornada con docentes del ciclo, para designar apoyo por sede y jornada (D.1.PAR.5). */
export interface SedeJornadaApoyo {
  sedeId: number
  sede: string
  jornada: string
  jornadaNombre: string
}

/** Fila del listado de ciclos (D.1.CIC.1 y D.1.REC.2): solo cantidades, nunca nombres ni calificaciones (Regla 3). */
export interface CicloResumen {
  id: number
  /** Solo en la vista territorial (D.1.REC.2). */
  establecimiento: string | null
  anio: number
  calendario: string
  estado: EstadoCiclo
  participantes: number
  valoradas: number
  notificadas: number
  enFirme: number
  excluidas: number
  puedeCerrar: boolean
  puedeReabrir: boolean
}

export interface CiclosParams {
  buscar: string
  anio: number | null
  calendario: string
  estado: EstadoCiclo | ""
  page: number
  pageSize: number
}

export interface AvanceEtapa {
  id: number
  tipo: TipoEtapa
  /** Nombre con que la muestra el ciclo («Seguimiento II», «Valoración intermedia»). */
  nombre: string
  inicio: string
  fin: string
  estado: EstadoEtapa
  /** null en las etapas Programadas («—»). */
  pendientes: number | null
}

/** Detalle del ciclo (D.1.CIC.5): avance por etapa y cantidades por estado, sin nombres ni calificaciones. */
export interface CicloDetalle {
  id: number
  tipo: "ESTABLECIMIENTO" | "RECTORES"
  establecimiento: string | null
  anio: number
  calendario: string
  estado: EstadoCiclo
  cronograma: string
  protocolo: string
  /** Año escolar del ciclo: los períodos de servicio de un participante van dentro de él. */
  periodoDesde: string
  periodoHasta: string
  etapas: AvanceEtapa[]
  porEstado: { estado: EstadoEvaluacion; cantidad: number }[]
  puedeCerrar: boolean
  puedeReabrir: boolean
  /** Participantes con nombres: solo para quien administra el establecimiento del ciclo. */
  puedeVerParticipantes: boolean
  puedeGestionarParticipantes: boolean
}

/** Cronograma publicado que se congelaría al abrir un ciclo (D.1.CIC.3 y D.1.REC.5). */
export interface CronogramaApertura {
  anio: number
  calendario: string
  version: number
  publicadoEl: string
  protocolo: string
  /** Fecha de apertura del cronograma: antes no se puede abrir el ciclo. */
  desde: string
}

export interface AperturaCiclo {
  establecimientos: { id: number; nombre: string }[]
  cronogramas: CronogramaApertura[]
  /** Ciclos que ya existen: no se abre otro igual. */
  existentes: { establecimientoId: number; anio: number; calendario: string }[]
  hoy: string
}

/** Cuántas evaluaciones siguen sin terminar, por estado (advertencia de Cerrar y Reabrir). */
export interface ConteoCierre {
  sinTerminar: number
  enFirme: number
  porEstado: { estado: EstadoEvaluacion; cantidad: number }[]
}

export interface PeriodoServicio {
  inicio: string
  fin: string
  tipo: TipoEvaluado
}

export interface FuncionarioRef {
  id: number
  nombre: string
  tipoDocumento: string
  documento: string
  cargo: string
}

/** Fila de Participantes (D.1.PAR.1): la evaluación del funcionario en el ciclo, sin calificaciones. */
export interface Participante {
  idEvaluacion: number
  funcionario: FuncionarioRef
  tipoEvaluado: TipoEvaluado
  condicionVinculacion: string
  mesesAcumulados: number
  elegible: boolean
  estado: EstadoEvaluacion
  conSolicitud: boolean
  puedeExcluir: boolean
  puedeReincorporar: boolean
  puedeDesignarApoyo: boolean
}

export interface ParticipantesParams {
  buscar: string
  tipoEvaluado: TipoEvaluado | ""
  elegible: boolean | null
  page: number
  pageSize: number
}

export interface EventoParticipante {
  fecha: string
  tipo: "INCLUSION" | "EXCLUSION" | "REINCORPORACION"
  motivo: string
  soportes: string[]
}

/** «Ver participante»: datos de solo lectura, sin calificaciones (Regla 3). */
export interface ParticipanteDetalle extends Participante {
  periodos: PeriodoServicio[]
  evaluador: string | null
  apoyos: { nombre: string; alcance: AlcanceApoyo }[]
  origen: "PROPUESTA" | "MANUAL"
  establecimiento: string
  historial: EventoParticipante[]
}

/** Vista previa del cálculo de Agregar participante (`POST /participantes/calcular`). */
export interface CalculoParticipante {
  tipoEvaluado: TipoEvaluado | null
  mesesAcumulados: number
  elegible: boolean
}

// --- Vista territorial (D.1.REC) ----------------------------------------------------------------------------

export interface CicloRectores {
  id: number
  anio: number
  calendario: string
  estado: EstadoCiclo
}

export interface EvaluacionRector {
  idEvaluacion: number
  rector: string
  establecimientoId: number
  establecimiento: string
  evaluadorId: number | null
  evaluador: string | null
  estado: EstadoEvaluacion
}

export interface RectoresParams {
  buscar: string
  estado: EstadoEvaluacion | ""
  evaluador: number | null
  page: number
  pageSize: number
}

export interface AperturaCicloRectores {
  cronogramas: CronogramaApertura[]
  existentes: { anio: number; calendario: string }[]
  elegibles: number
  total: number
  hoy: string
}

export interface UsuarioTerritorial {
  id: number
  nombre: string
  rol: string
}

// --- Evaluaciones y ficha (D.2) -----------------------------------------------------------------------------

/**
 * Función de la persona en una evaluación (Regla 10): decide qué ve y qué puede hacer. El evaluado es la función de
 * Mi evaluación (D.6), que usa la misma ficha.
 */
export type FuncionEvaluacion = "EVALUADOR" | "APOYO" | "SUPERIOR" | "EVALUADO"

/** Pestañas de la ficha (contrato §4.2): las decide el back según la función y el estado. */
export type PestanaFicha =
  | "RESUMEN"
  | "COMPROMISOS"
  | "EVIDENCIAS"
  | "SEGUIMIENTOS"
  | "VALORACION_PRELIMINAR"
  | "VALORACION"
  | "NOTIFICACION"
  | "PLAN"
  | "ANTERIORES"

/** Acciones de una fila del listado de Evaluaciones (D.2.LIS.3 y 5); las que no aplican llegan en `false`. */
export interface PermisosEvaluacion {
  abrirFicha: boolean
  registrarSeguimiento: boolean
  aportarEvidencia: boolean
  registrarValoracion: boolean
  notificar: boolean
  resolverRecurso: boolean
  /** Evaluador antes de notificar; superior jerárquico después (D.2.LIS.4). */
  anular: boolean
  /** Solo la entidad territorial (D.2.FIC.9). */
  reasignarEvaluador: boolean
  /** Solo En firme y el Administrador territorial (D.2.LIS.6, Regla 25). */
  anularAutoridad: boolean
}

/** Fila de Evaluaciones (D.2.LIS.1 y 5). Nunca trae calificaciones (Regla 3). */
export interface EvaluacionResumen {
  id: number
  funcionario: { nombre: string; tipoDocumento: string; documento: string }
  tipoEvaluado: TipoEvaluado
  cicloId: number
  /** Año del ciclo. */
  ciclo: number
  establecimiento: string
  estado: EstadoEvaluacion
  etapaActual: string | null
  limite: string | null
  pendientes: number
  conSolicitud: boolean
  enFirmeDesde: string | null
  /** null en la vista territorial cuando la persona no tiene función en el caso. */
  funcion: FuncionEvaluacion | null
  puede: PermisosEvaluacion
}

export interface EvaluacionesParams {
  buscar: string
  /** Año del ciclo. */
  ciclo: number | null
  estado: EstadoEvaluacion | ""
  tipoEvaluado: TipoEvaluado | ""
  conPendientes: boolean | null
  page: number
  pageSize: number
}

/** Acciones de la ficha que dependen de la función y del estado (contrato §4.2). */
export interface PermisosFicha {
  proponerCompromiso: boolean
  aportarEvidencia: boolean
  /** El evaluador registra el seguimiento (D.2.FIC.14). */
  registrarSeguimiento: boolean
  /** El apoyo registra sus observaciones en el seguimiento (D.2.FIC.14a). */
  observarSeguimiento: boolean
  registrarValoracion: boolean
  notificar: boolean
  anular: boolean
  /** Protocolo en PDF (D.2.DOC.1): con calificaciones, solo el evaluador (desde Valorada) y el evaluado (desde Notificada). */
  descargarProtocolo: boolean
}

export interface AccionPlanAnterior {
  competencia: string
  accion: string
  fechaLimite: string
  /** Código de `ED_ESTADO_ACCION`. */
  estado: string
}

/** Plan de desarrollo del ciclo anterior de quien venía de un No satisfactorio (D.2.FIC.1a). */
export interface PlanAnterior {
  ciclo: number
  /** Código de `ED_NIVEL_DESEMPENO`: solo lo reciben el evaluador y el evaluado (Regla 3). */
  nivel: string
  /** Código de `ED_ESTADO_PLAN`. */
  estadoPlan: string
  acciones: AccionPlanAnterior[]
}

/** Resumen de la ficha y lo que la persona puede ver y hacer en ella (`GET /evaluaciones/:id`, D.2.FIC.1). */
export interface FichaEvaluacion {
  id: number
  cicloId: number
  ciclo: number
  establecimiento: string
  estado: EstadoEvaluacion
  funcion: FuncionEvaluacion
  /** Quien consulta: firma lo que aporta («Aportada por: Martha López · Evaluador»). */
  persona: string
  evaluado: { nombre: string; tipoDocumento: string; documento: string; tipoEvaluado: TipoEvaluado }
  evaluador: { nombre: string; cargo: string } | null
  apoyos: { nombre: string; cargo: string }[]
  etapaActual: { nombre: string; hasta: string } | null
  pendientes: { cantidad: number; detalle: string | null }
  conSolicitud: boolean
  planAnterior: PlanAnterior | null
  /** Año escolar del ciclo: las fechas de evidencias y compromisos van dentro de él. */
  rangoCiclo: { desde: string; hasta: string }
  /** Fecha del servidor: tope de las fechas de evidencias y seguimientos (no se registran a futuro). */
  hoy: string
  pestanas: PestanaFicha[]
  puede: PermisosFicha
}

/** `ED_ESTADO_COMPROMISO`. */
export type EstadoCompromiso = "EN_CONCERTACION" | "CONCERTADO" | "DEVUELTO"

export interface Autoria {
  nombre: string
  funcion: FuncionEvaluacion
}

/** Compromiso concertado entre evaluador y evaluado (D.2.FIC.2). */
export interface Compromiso {
  id: number
  competenciaId: number
  competencia: string
  compromiso: string
  evidenciaEsperada: string
  fechaRevision: string | null
  propuestoPor: Autoria
  estado: EstadoCompromiso
  /** Observaciones de la devolución. */
  observaciones: string | null
  /** Solo la parte que no lo propuso, mientras está En concertación. */
  puedeDecidir: boolean
}

/** Competencia del protocolo congelado que aplica al tipo de evaluado. */
export interface CompetenciaEvaluacion {
  id: number
  nombre: string
  tipo: TipoCompetencia
  areaGestion: string | null
}

export interface ArchivoEvidencia {
  /** Id del file-service; null en los datos de prueba. */
  id: number | null
  nombre: string
}

/** Evidencia de la carpeta (D.2.FIC.3). Retirada no se muestra: queda en la Bitácora. */
export interface Evidencia {
  id: number
  fecha: string
  /** Código de `ED_TIPO_EVIDENCIA`. */
  tipo: string
  competencias: { id: number; nombre: string }[]
  descripcion: string
  aportadaPor: Autoria
  archivos: ArchivoEvidencia[]
  /** Solo quien la aportó y antes de la valoración (D.2.FIC.13). */
  puedeRetirar: boolean
}

/**
 * Un ítem de seguimiento del cronograma (D.2.FIC.4): están todos, también los que aún no se registran. Lo registrado
 * no se modifica (Regla 16).
 */
export interface Seguimiento {
  id: number
  etapaId: number
  etapa: string
  /** Fin de la etapa («Seguimiento II · hasta el 30/09/2026»). */
  hasta: string
  inicio: string
  registrado: boolean
  fecha: string | null
  observacionesEvaluador: string | null
  acuerdos: string | null
  observacionesApoyo: string | null
  fechaApoyo: string | null
  observacionesEvaluado: string | null
  /** Hasta cuándo el evaluado puede escribir sus observaciones (el cierre de la etapa). */
  observacionesEvaluadoHasta: string
  puedeRegistrar: boolean
  puedeObservarApoyo: boolean
  puedeObservarEvaluado: boolean
}

/** Quien puede reemplazar al evaluador (D.2.FIC.9). */
export interface EvaluadorCandidato {
  id: number
  nombre: string
  cargo: string
}

// --- Valoración, valoración preliminar, notificación y plan de desarrollo (D.2.FIC.5 a 20; contrato §4.6 a §4.9) ---

/** `ED_NIVEL_DESEMPENO`. Solo lo reciben el evaluador y, desde Notificada, el evaluado (Regla 3). */
export type NivelDesempeno = "SOBRESALIENTE" | "SATISFACTORIO" | "NO_SATISFACTORIO"

/** Estado de una valoración: fijo del flujo, no es lista (contrato, «Listas de valores»). */
export type EstadoValoracion = "BORRADOR" | "REGISTRADA"

export type TipoValoracion = "VALORACION_INTERMEDIA" | "VALORACION_FINAL"

/** Una evidencia de la carpeta asociada a una competencia valorada. */
export interface EvidenciaAsociada {
  id: number
  descripcion: string
}

/** Una competencia del protocolo congelado dentro de una valoración (D.2.FIC.5). */
export interface CompetenciaValorada {
  id: number
  nombre: string
  tipo: TipoCompetencia
  /** Código de `ED_AREA_GESTION` («Funcional · Académica» bajo el nombre). */
  areaGestion: string | null
  /** Peso relativo de la competencia dentro de su tipo (protocolo). */
  pesoRelativo: number
  puntaje: number | null
  sustento: string
  evidencias: EvidenciaAsociada[]
  nivel: NivelDesempeno | null
}

/** Base copiada de la valoración preliminar que todavía se puede deshacer (D.2.FIC.5a-bis y 5b). */
export interface BasePreliminar {
  autor: string
  copiadaEl: string
}

/** Una valoración del ciclo (intermedia o final) con su peso del cronograma (D.2.FIC.5). */
export interface Valoracion {
  id: number
  /** «Valoración I», «Valoración final». */
  nombre: string
  tipo: TipoValoracion
  /** Peso en la calificación final (%, del cronograma congelado). */
  peso: number
  estado: EstadoValoracion
  inicio: string
  fin: string
  registradaEl: string | null
  competencias: CompetenciaValorada[]
  promedioFuncional: number | null
  promedioComportamental: number | null
  /** Con decimales: solo la final se redondea. */
  calificacion: number | null
  nivel: NivelDesempeno | null
  observacionesGenerales: string | null
  /** Borrador editable por el evaluador. */
  puedeEditar: boolean
  puedeRegistrar: boolean
  /** Por qué no se puede registrar (tooltip del botón). */
  motivoNoRegistra: string | null
  basePreliminar: BasePreliminar | null
}

/** `GET /evaluaciones/:id/valoraciones`: las valoraciones del ciclo y el resultado final. */
export interface ValoracionesEvaluacion {
  valoraciones: Valoracion[]
  /** Entera; null mientras falte alguna calificación. */
  calificacionFinal: number | null
  nivel: NivelDesempeno | null
  /** Para el evaluado antes de Notificada: no recibe nada (Regla 18). */
  reservada: boolean
}

/** Respuesta de registrar una valoración (D.2.FIC.6, 6a y 15). */
export interface ResultadoRegistroValoracion {
  id: number
  estadoEvaluacion: EstadoEvaluacion
  nivel: NivelDesempeno | null
  /** Segunda No satisfactoria consecutiva: el sistema solo avisa (D.2.FIC.15). */
  avisoConsecutiva: boolean
  /** Ciclos de las dos valoraciones No satisfactorias («ciclos 2025 y 2026»). */
  ciclosConsecutivos: number[]
}

export interface CompetenciaPreliminar {
  id: number
  nombre: string
  tipo: TipoCompetencia
  areaGestion: string | null
  puntajeSugerido: number | null
  sustento: string
  evidencias: EvidenciaAsociada[]
}

/**
 * Valoración preliminar del apoyo (D.2.FIC.20 a 20b). El apoyo recibe su borrador; el evaluador, solo lo enviado. No
 * calcula promedios ni nivel. No aplica a rectores.
 */
export interface ValoracionPreliminar {
  /** null: el apoyo aún no la escribe (evaluador: aún no la envía). */
  estado: "BORRADOR" | "ENVIADA" | null
  autor: string | null
  enviadaEl: string | null
  /** El apoyo cambió lo enviado y no lo ha vuelto a enviar. */
  cambiosSinEnviar: boolean
  competencias: CompetenciaPreliminar[]
  puedeEditar: boolean
  puedeEnviar: boolean
  /** Evaluador: copiarla a su borrador (D.2.FIC.20c). */
  puedeUsarComoBase: boolean
  /** Valoración en borrador a la que se copiaría. */
  valoracionDestinoId: number | null
  motivoNoUsa: string | null
}

/** `ED_TIPO_NOTIFICACION`. */
export type TipoNotificacion = "PERSONAL" | "ELECTRONICA" | "EDICTO"

/** La notificación registrada (la última). */
export interface NotificacionRegistrada {
  id: number
  tipo: TipoNotificacion
  registradaEl: string
  /** Personal: fecha y hora de la citación (`yyyy-MM-ddTHH:mm`). */
  fechaHora: string | null
  lugar: string | null
  /** Personal: null mientras no se registra. */
  asistio: boolean | null
  /** Edicto. */
  fijacion: string | null
  desfijacion: string | null
  /** Electrónica. */
  enviadaEl: string | null
  correo: string | null
  abiertaEl: string | null
}

/** Notificación y recursos (D.2.FIC.7, 7a y 7b; contrato §4.8). */
export interface NotificacionEvaluacion {
  /** Electrónica solo si el evaluado la autorizó (D.6.MIE.1). */
  electronicaAutorizada: boolean
  autorizadaEl: string | null
  correo: string | null
  diasFijacionEdicto: number
  diasAbrirElectronica: number
  registrada: NotificacionRegistrada | null
  notificadaEl: string | null
  /** Fin del plazo para interponer recursos (lo calcula el back en días hábiles). */
  recursoHasta: string | null
  protocoloFirmado: { id: number | null; nombre: string } | null
  puedeNotificar: boolean
  motivoNoNotifica: string | null
  /** Personal: después de la fecha de la citación y mientras no se registre. */
  puedeRegistrarAsistencia: boolean
  puedeCargarProtocolo: boolean
  /** Desfijación para la fecha de fijación consultada (`?FIJACION=`). */
  desfijacion: string | null
}

/** `ED_ESTADO_ACCION`. */
export type EstadoAccionPlan = "PENDIENTE" | "EN_CURSO" | "CUMPLIDA" | "NO_CUMPLIDA"

/** `ED_ESTADO_PLAN`. */
export type EstadoPlan = "EN_CONCERTACION" | "CONCERTADO" | "CERRADO"

/** Concertación de una acción: el evaluado la acepta o la devuelve (nombre de la devuelta por confirmar). */
export type ConcertacionAccion = "EN_CONCERTACION" | "CONCERTADO" | "DEVUELTO"

export interface AvanceAccion {
  fecha: string
  estado: EstadoAccionPlan
  avance: string
  por: Autoria
}

/** Acción del plan de desarrollo (D.2.FIC.8). */
export interface AccionPlan {
  id: number
  competenciaId: number
  competencia: string
  accion: string
  responsable: string
  fechaLimite: string
  concertacion: ConcertacionAccion
  estado: EstadoAccionPlan
  observaciones: string | null
  creada: string
  avances: AvanceAccion[]
  puedeRegistrarAvance: boolean
  /** El evaluado acepta o devuelve (Mi evaluación, D.6.MIE.10a). */
  puedeDecidir: boolean
  /** El evaluador ajusta una acción Devuelta y la vuelve a proponer. */
  puedeReproponer: boolean
}

/** Plan de desarrollo (D.2.FIC.8; contrato §4.9). Solo evaluador y evaluado. */
export interface PlanDesarrollo {
  /** null: sin acciones todavía. */
  estado: EstadoPlan | null
  /** Obligatorio con un No satisfactorio. */
  obligatorio: boolean
  /** Las fechas límite van después de esta fecha (la notificación o, antes de notificar, hoy). */
  fechaMinima: string
  acciones: AccionPlan[]
  puedeProponer: boolean
  puedeCerrar: boolean
  motivoNoCierra: string | null
}

// --- Mi evaluación (D.6; contrato §7) ---------------------------------------------------------------------------

/** `ED_TIPO_RECURSO`. */
export type TipoRecurso = "REPOSICION" | "APELACION"

/** Calificación final, nivel y promedios de la valoración final: solo desde Notificada (Regla 18, D.6.MIE.2). */
export interface ResultadoEvaluacion {
  calificacionFinal: number | null
  nivel: NivelDesempeno | null
  promedioFuncional: number | null
  promedioComportamental: number | null
}

/** Recurso que el evaluado ya presentó y está por resolver (aviso de la evaluación En recurso). */
export interface RecursoPresentado {
  /** Para abrir su detalle; null si el back aún no lo envía. */
  id: number | null
  tipo: TipoRecurso
  presentado: string
  /** Fin del plazo para resolverlo (15 días hábiles; lo calcula el back). */
  resolverHasta: string
}

/** Lo que el evaluado puede hacer en Mi evaluación, además de lo de la ficha (`puede` de `GET /mi-evaluacion`). */
export interface PermisosMiEvaluacion {
  presentarRecurso: boolean
  /** Presentar solicitud sobre el evaluador (recusación, D.6.MIE.4). */
  recusar: boolean
  solicitarEvaluacion: boolean
  /** Prender o apagar la autorización de la notificación electrónica (antes de notificar). */
  autorizarNotificacion: boolean
}

/**
 * Mi evaluación (`GET /mi-evaluacion`, D.6.MIE.1 y 2): la ficha con la función evaluado más lo propio del evaluado.
 * Antes de Notificada no trae resultado (Regla 3).
 */
export interface MiEvaluacion {
  ficha: FichaEvaluacion
  autorizaNotificacionElectronica: boolean
  autorizadaEl: string | null
  correo: string | null
  notificadaEl: string | null
  recursoHasta: string | null
  enFirmeDesde: string | null
  resultado: ResultadoEvaluacion | null
  /** «Seguimiento I registrado el 12/06/2026». */
  resumenSeguimientos: string
  /** «1 concertado, 1 por aceptar». */
  resumenCompromisos: string
  /** Tipos de recurso que puede presentar ahora (la apelación solo procede con la evaluación Notificada). */
  tiposRecurso: TipoRecurso[]
  recursoPresentado: RecursoPresentado | null
  /** El último recurso resuelto (fase 5): el aviso al evaluado, sin calificaciones, con el enlace a su detalle. */
  recursoResuelto: { id: number; tipo: TipoRecurso; resuelto: string; decision: "CONFIRMA" | "MODIFICA" } | null
  /** Fecha de la solicitud sobre el evaluador aún sin decidir. */
  solicitudPresentadaEl: string | null
  /** Ya pidió la evaluación tras vencer la etapa de valoración (D.6.MIE.5). */
  evaluacionSolicitadaEl: string | null
  /** Parámetro «Días para resolver recursos» (Sección 8.3), para el texto de Presentar recurso. */
  diasResolverRecursos: number | null
  puede: PermisosMiEvaluacion
  /** Por qué no puede (tooltip del botón deshabilitado); null si puede. */
  motivos: { presentarRecurso: string | null; recusar: string | null; solicitarEvaluacion: string | null }
}

/** Una evaluación propia En firme de un ciclo anterior (D.6.MIE.11): sin puntajes, solo el nivel. */
export interface EvaluacionAnterior {
  id: number
  ciclo: number
  establecimiento: string
  enFirmeDesde: string | null
  nivel: NivelDesempeno | null
}

// --- Recursos y solicitudes sobre el evaluador (D.3; contrato §5) -----------------------------------------------

/** `ED_DECISION_RECURSO`. */
export type DecisionRecurso = "CONFIRMA" | "MODIFICA"
/** `ED_ESTADO_RECURSO`. */
export type EstadoRecurso = "PRESENTADO" | "RESUELTO"
/** `ED_TIPO_SOLICITUD`. */
export type TipoSolicitud = "IMPEDIMENTO" | "RECUSACION"
/** `ED_DECISION_SOLICITUD`. */
export type DecisionSolicitud = "ACEPTADA" | "RECHAZADA"
/** `ED_ESTADO_SOLICITUD`. */
export type EstadoSolicitud = "PRESENTADA" | "DECIDIDA"
/** Quién resuelve el recurso: el evaluador (reposición) o el superior jerárquico (apelación, se remite sola). */
export type ResuelveRecurso = "EVALUADOR" | "SUPERIOR"
/**
 * Función de quien consulta en un recurso o una solicitud: evaluador, superior jerárquico, Administrador territorial
 * (solo consulta, sin calificaciones) o evaluado (lo propio).
 */
export type FuncionRecurso = "EVALUADOR" | "SUPERIOR" | "TERRITORIAL" | "EVALUADO"

export interface RecursosParams {
  buscar: string
  estado: EstadoRecurso | ""
  page: number
  pageSize: number
}

/** Fila de Recursos (D.3.REC.1): sin calificaciones (Regla 3). */
export interface RecursoResumen {
  id: number
  evaluacionId: number
  evaluado: string
  tipo: TipoRecurso
  /** Fecha y hora; la lista muestra solo la fecha. */
  presentado: string
  resuelve: ResuelveRecurso
  estado: EstadoRecurso
  /** Marca «Plazo vencido» bajo el nombre (la ven el evaluador, el superior y el Administrador territorial). */
  plazoVencido: boolean
  funcion: FuncionRecurso
  puedeResolver: boolean
  /** Por qué no puede resolverlo (tooltip del ícono deshabilitado). */
  motivoNoResuelve: string | null
}

/** Una competencia de una valoración registrada, para ajustarla (D.3.REC.4). */
export interface CompetenciaRecurso {
  id: number
  nombre: string
  tipo: TipoCompetencia
  areaGestion: string | null
  /** Peso relativo en el protocolo. */
  peso: number
  puntaje: number | null
}

/** Valoración registrada del ciclo que se puede ajustar (D.3.REC.4): solo para quien resuelve. */
export interface ValoracionRecurso {
  id: number
  nombre: string
  peso: number
  calificacion: number | null
  competencias: CompetenciaRecurso[]
}

/** Una versión de la valoración (D.3.REC.5): «Valoración registrada» o «Ajustada por el recurso», con la marca Vigente. */
export interface VersionValoracion {
  version: number
  origen: "REGISTRADA" | "AJUSTADA"
  fecha: string
  valoraciones: { nombre: string; peso: number; calificacion: number | null }[]
  calificacionFinal: number | null
  nivel: NivelDesempeno | null
  vigente: boolean
}

/**
 * Detalle de un recurso (`GET /recursos/:id`, D.3.REC.2 y 5). `valoraciones` llega solo a quien puede resolverlo y
 * `versiones`, solo a quien lo resolvió y al evaluado (Regla 3); a los demás, null.
 */
export interface RecursoDetalle {
  id: number
  evaluacionId: number
  evaluado: string
  tipoEvaluado: TipoEvaluado
  ciclo: number
  tipo: TipoRecurso
  presentado: string
  motivos: string
  soportes: ArchivoEvidencia[]
  resuelve: ResuelveRecurso
  /** «Martha López (evaluador)»: quien lo resuelve o lo resolvió. */
  resuelvePor: string | null
  resolverHasta: string | null
  estado: EstadoRecurso
  plazoVencido: boolean
  decision: DecisionRecurso | null
  motivacion: string | null
  /** Fecha y hora de la resolución. */
  resuelto: string | null
  conCalificaciones: boolean
  versiones: VersionValoracion[] | null
  valoraciones: ValoracionRecurso[] | null
  puedeResolver: boolean
  funcion: FuncionRecurso
}

/** Ajuste de una valoración: los puntajes nuevos con su sustento (solo las competencias que cambian). */
export interface AjusteValoracion {
  valoracionId: number
  competencias: { competenciaId: number; puntaje: number; sustento: string }[]
}

export interface ResultadoResolucion {
  id: number
  estadoEvaluacion: EstadoEvaluacion
  /** «Se avisó a Luisa Duarte, sin calificaciones.» */
  aviso: string
}

export interface SolicitudesParams {
  buscar: string
  tipo: TipoSolicitud | ""
  estado: EstadoSolicitud | ""
  page: number
  pageSize: number
}

/** Fila de Solicitudes sobre el evaluador (D.3.SOL.1). */
export interface SolicitudResumen {
  id: number
  evaluacionId: number
  evaluado: string
  /** null cuando quien consulta es el evaluador (la columna no se muestra). */
  evaluador: string | null
  tipo: TipoSolicitud
  presentada: string
  estado: EstadoSolicitud
  funcion: FuncionRecurso
  puedeDecidir: boolean
  motivoNoDecide: string | null
}

/** Detalle de una solicitud (Ver detalle y Decidir, D.3.SOL.2). */
export interface SolicitudDetalle extends SolicitudResumen {
  causal: string
  soportes: ArchivoEvidencia[]
  presentadaPor: { nombre: string; funcion: FuncionEvaluacion }
  decision: {
    decision: DecisionSolicitud
    sustituto: string | null
    motivacion: string
    decididaEl: string
    por: string
  } | null
}

/** Evaluación de la lista de «Presentar impedimento» (D.3.SOL.3): las que tiene a cargo quien consulta. */
export interface EvaluacionImpedimento {
  id: number
  evaluado: string
  tipoEvaluado: TipoEvaluado
  ciclo: number
}

/** Candidato a evaluador sustituto (D.3.SOL.2): nunca el evaluador anterior ni el evaluado. */
export interface SustitutoCandidato {
  id: number
  nombre: string
  cargo: string
}

// --- Consolidado (D.4; contrato §6) ------------------------------------------------------------------------------

/** `ED_AGRUPAR_CONSOLIDADO`. */
export type AgruparConsolidado = "ESTABLECIMIENTO" | "SEDE" | "TIPO_EVALUADO" | "AREA_GESTION"

export interface ConsolidadoParams {
  buscar: string
  /** Año del ciclo; null = todos los ciclos del alcance. */
  ciclo: number | null
  page: number
  pageSize: number
}

export interface ResultadosConsolidadoParams extends ConsolidadoParams {
  agrupar: AgruparConsolidado
}

/** Avance (D.4.CON.1): cantidades por estado de un ciclo de un establecimiento, nunca nombres (Regla 11). */
export interface AvanceConsolidado {
  establecimientoId: number
  establecimiento: string
  cicloId: number
  ciclo: number
  enSeguimiento: number
  valoradas: number
  notificadas: number
  enRecurso: number
  enFirme: number
  excluidas: number
}

/** Resultados agregados (D.4.CON.2): solo En firme; las celdas reservadas llegan en null con su motivo. */
export interface ResultadoConsolidado {
  grupo: string
  enFirme: number
  sobresaliente: number | null
  satisfactorio: number | null
  noSatisfactorio: number | null
  reservadas: CeldaReservada[]
  grupoMinimo: number
}

/** Un indicador del resumen de Seguimiento de la enseñanza (D.7.SIS.1); `valor` nulo sin datos. */
export interface IndicadorSistema {
  id: string
  indicador: string
  valor: number | null
  unidad: "CANTIDAD" | "PORCENTAJE"
}

/** Evidencia del sistema (D.7.SIS.1 y 2): el resumen del período vigente que el evaluado adjunta o descarta una vez. */
export interface EvidenciaSistema {
  disponible: boolean
  periodo: string | null
  indicadores: IndicadorSistema[]
  decision: "ADJUNTADA" | "DESCARTADA" | null
  descripcionSugerida: string | null
  puedeDecidir: boolean
}

/** Resumen ya adjuntado a la carpeta, con los indicadores como estaban ese día. */
export interface ResumenSistemaAdjuntado {
  fkEvidencia: number
  periodo: string
  indicadores: IndicadorSistema[]
}

/** Filtros del listado de encuestas del ciclo (D.7.ENC.1). */
export interface EncuestasCicloParams {
  buscar: string
  estado: "" | "ABIERTO" | "CERRADO"
  page: number
  pageSize: number
}

/** Formato de la exportación estructurada (`ED_FORMATO_EXPORTACION`). */
export type FormatoExportacion = "XLSX" | "CSV"

/** Opciones de Exportar resultados (estructurada) (D.8.EXP.1): ciclos con evaluaciones En firme y establecimientos del alcance. */
export interface OpcionesExportacion {
  ciclos: number[]
  establecimientos: { id: number; nombre: string }[]
  grupoMinimo: number
}

/** Ciclo, establecimientos (vacío = todos los del alcance) y agrupación de la exportación estructurada. */
export interface ExportacionParams {
  ciclo: number
  establecimientos: number[]
  agrupar: AgruparConsolidado
}

/** Una fila de la vista previa (D.8.EXP.2): un establecimiento y una agrupación, solo En firme. */
export interface FilaExportacion extends ResultadoConsolidado {
  ciclo: number
  codigoDane: string | null
  establecimiento: string
}
