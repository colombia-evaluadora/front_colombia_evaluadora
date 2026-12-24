/**
 * Filas del back (snake_case) y su conversión al dominio, más los cuerpos (UPPER_SNAKE) que se mandan. Un solo
 * archivo para todo el módulo: el contrato está en docs/evaluacion-desempeno/contrato-back.md.
 */
import type { CeldaReservada } from "@/features/evaluacion-desempeno/lib/consolidado"
import type {
  AlcanceApoyo,
  AvanceConsolidado,
  ResultadoConsolidado,
  EvidenciaSistema,
  FilaExportacion,
  OpcionesExportacion,
  AperturaCiclo,
  AperturaCicloRectores,
  ArchivoEvidencia,
  AvanceEtapa,
  CalculoParticipante,
  CicloDetalle,
  CicloRectores,
  CicloResumen,
  Competencia,
  CompetenciaEvaluacion,
  Compromiso,
  ConteoCierre,
  ContextoDesempeno,
  Cronograma,
  CronogramaApertura,
  EstadoCiclo,
  EstadoCompromiso,
  EstadoEtapa,
  EstadoEvaluacion,
  Etapa,
  EvaluacionRector,
  EvaluacionResumen,
  EvaluadorCandidato,
  EventoParticipante,
  Evidencia,
  FichaEvaluacion,
  FuncionarioRef,
  FuncionEvaluacion,
  Parametros,
  Participante,
  ParticipanteDetalle,
  PeriodoServicio,
  PermisosEvaluacion,
  PestanaFicha,
  Protocolo,
  ProtocoloResumen,
  Seguimiento,
  TipoCompetencia,
  TipoEtapa,
  TipoEvaluado,
  UsuarioTerritorial,
  AccionPlan,
  AvanceAccion,
  CompetenciaPreliminar,
  CompetenciaValorada,
  ConcertacionAccion,
  EstadoAccionPlan,
  EstadoPlan,
  EstadoValoracion,
  EvidenciaAsociada,
  NivelDesempeno,
  NotificacionEvaluacion,
  NotificacionRegistrada,
  PlanDesarrollo,
  ResultadoRegistroValoracion,
  TipoNotificacion,
  TipoValoracion,
  Valoracion,
  ValoracionesEvaluacion,
  ValoracionPreliminar,
  EvaluacionAnterior,
  MiEvaluacion,
  TipoRecurso,
  DecisionRecurso,
  DecisionSolicitud,
  EstadoRecurso,
  EstadoSolicitud,
  EvaluacionImpedimento,
  FuncionRecurso,
  RecursoDetalle,
  RecursoResumen,
  ResuelveRecurso,
  ResultadoResolucion,
  SolicitudDetalle,
  SolicitudResumen,
  SustitutoCandidato,
  TipoSolicitud,
  VersionValoracion,
} from "@/features/evaluacion-desempeno/api/types"

type SN = "S" | "N"
const sn = (v: SN | null | undefined) => v === "S"
const aSN = (v: boolean): SN => (v ? "S" : "N")

export interface ContextoRow {
  nivel: "ESTABLECIMIENTO" | "TERRITORIAL"
  es_evaluador: SN
  es_apoyo: SN
  es_evaluador_rectores: SN
  es_superior_jerarquico: SN
  tiene_evaluacion_propia: SN
  puede_configurar: SN
  /** Abre y cierra ciclos y administra participantes (establecimiento), o el ciclo de rectores y la reapertura (territorial). */
  puede_gestionar_ciclos: SN
  /** Consulta el Consolidado (D.4): Administrador del establecimiento y roles territoriales. */
  puede_ver_consolidado: SN
  establecimiento: { id: number; nombre: string; oficial: SN } | null
}

export const toContexto = (r: ContextoRow): ContextoDesempeno => ({
  nivel: r.nivel,
  esEvaluador: sn(r.es_evaluador),
  esApoyo: sn(r.es_apoyo),
  esEvaluadorRectores: sn(r.es_evaluador_rectores),
  esSuperiorJerarquico: sn(r.es_superior_jerarquico),
  tieneEvaluacionPropia: sn(r.tiene_evaluacion_propia),
  puedeConfigurar: sn(r.puede_configurar),
  puedeGestionarCiclos: sn(r.puede_gestionar_ciclos),
  puedeVerConsolidado: sn(r.puede_ver_consolidado),
  establecimiento: r.establecimiento ? { ...r.establecimiento, oficial: sn(r.establecimiento.oficial) } : null,
})

// --- Protocolos ---------------------------------------------------------------------------------------------

export interface ProtocoloRow {
  id: number
  nombre: string
  version: string
  acto_adopcion: string
  vigente_desde: string
  usado_en_ciclos: number
  estado: "ACTIVO" | "INACTIVO"
  puede_editar: SN
  total_count?: number
}

export interface CompetenciaRow {
  id: number
  nombre: string
  tipo: TipoCompetencia
  aplica_a: TipoEvaluado[]
  area_gestion: string | null
  descriptor: string | null
  peso: number
}

export interface ProtocoloDetalleRow extends ProtocoloRow {
  competencias: CompetenciaRow[]
}

export const toProtocoloResumen = (r: ProtocoloRow): ProtocoloResumen => ({
  id: r.id,
  nombre: r.nombre,
  version: r.version,
  actoAdopcion: r.acto_adopcion,
  vigenteDesde: r.vigente_desde,
  usadoEnCiclos: r.usado_en_ciclos,
  estado: r.estado,
  puedeEditar: sn(r.puede_editar),
})

const toCompetencia = (r: CompetenciaRow): Competencia => ({
  id: r.id,
  nombre: r.nombre,
  tipo: r.tipo,
  aplicaA: r.aplica_a,
  areaGestion: r.area_gestion,
  descriptor: r.descriptor ?? "",
  peso: r.peso,
})

export const toProtocolo = (r: ProtocoloDetalleRow): Protocolo => ({
  ...toProtocoloResumen(r),
  competencias: r.competencias.map(toCompetencia),
})

/** Datos que se guardan de un protocolo (crear, editar o versión nueva). */
export interface ProtocoloValores {
  nombre: string
  version: string
  actoAdopcion: string
  vigenteDesde: string
  competencias: Competencia[]
}

export const toProtocoloBody = (v: ProtocoloValores) => ({
  NOMBRE: v.nombre.trim(),
  VERSION: v.version,
  ACTO_ADOPCION: v.actoAdopcion.trim(),
  DESDE: v.vigenteDesde,
  COMPETENCIAS: v.competencias.map((c) => ({
    NOMBRE: c.nombre.trim(),
    TIPO: c.tipo,
    APLICA_A: c.aplicaA,
    // El área de gestión solo aplica a las funcionales.
    AREA_GESTION: c.tipo === "FUNCIONAL" ? c.areaGestion : null,
    DESCRIPTOR: c.descriptor.trim() || null,
    PESO: c.peso,
  })),
})

// --- Cronograma ---------------------------------------------------------------------------------------------

export interface EtapaRow {
  id: number
  tipo: TipoEtapa
  nombre: string | null
  inicio: string
  fin: string
  peso: number | null
}

export interface CronogramaRow {
  id: number | null
  anio: number
  calendario: string
  version: number
  estado: "BORRADOR" | "PUBLICADO"
  protocolo: { id: number; nombre: string; version: string } | null
  etapas: EtapaRow[]
  /** Fecha de la última publicación (la de la versión anterior si esta va en borrador); null si nunca se publicó. */
  publicado_el?: string | null
}

const toEtapa = (r: EtapaRow): Etapa => ({ ...r })

export const toCronograma = (r: CronogramaRow): Cronograma => ({
  id: r.id,
  anio: r.anio,
  calendario: r.calendario,
  version: r.version,
  estado: r.estado,
  protocoloId: r.protocolo?.id ?? null,
  etapas: r.etapas.map(toEtapa),
})

export const toCronogramaBody = (c: Cronograma) => ({
  ANIO: c.anio,
  CALENDARIO: c.calendario,
  PROTOCOLO: c.protocoloId,
  ETAPAS: c.etapas.map((e) => ({
    ID: e.id,
    TIPO: e.tipo,
    NOMBRE: e.nombre?.trim() || null,
    INICIO: e.inicio,
    FIN: e.fin,
    PESO: e.peso,
  })),
})

// --- Parámetros ---------------------------------------------------------------------------------------------

export interface ParametrosRow {
  dias_resolver_recursos: number
  dias_decidir_impedimento: number
  dias_decidir_recusacion: number
  plazo_interponer_recursos: number
  dias_abrir_notificacion_electronica: number
  dias_fijacion_edicto: number
  dias_recordatorio_recurso: number
  grupo_minimo_resultados: number
}

export const toParametros = (r: ParametrosRow): Parametros => ({
  diasResolverRecursos: r.dias_resolver_recursos,
  diasDecidirImpedimento: r.dias_decidir_impedimento,
  diasDecidirRecusacion: r.dias_decidir_recusacion,
  plazoInterponerRecursos: r.plazo_interponer_recursos,
  diasAbrirNotificacionElectronica: r.dias_abrir_notificacion_electronica,
  diasFijacionEdicto: r.dias_fijacion_edicto,
  diasRecordatorioRecurso: r.dias_recordatorio_recurso,
  grupoMinimoResultados: r.grupo_minimo_resultados,
})

export const toParametrosBody = (p: Parametros) => ({
  DIAS_RESOLVER_RECURSOS: p.diasResolverRecursos,
  DIAS_DECIDIR_IMPEDIMENTO: p.diasDecidirImpedimento,
  DIAS_DECIDIR_RECUSACION: p.diasDecidirRecusacion,
  PLAZO_INTERPONER_RECURSOS: p.plazoInterponerRecursos,
  DIAS_ABRIR_NOTIFICACION_ELECTRONICA: p.diasAbrirNotificacionElectronica,
  DIAS_FIJACION_EDICTO: p.diasFijacionEdicto,
  DIAS_RECORDATORIO_RECURSO: p.diasRecordatorioRecurso,
  GRUPO_MINIMO_RESULTADOS: p.grupoMinimoResultados,
})

export { aSN }

// --- Ciclos y participantes (D.1; contrato §3) --------------------------------------------------------------

export interface CicloRow {
  id: number
  establecimiento?: string | null
  anio: number
  calendario: string
  estado: EstadoCiclo
  participantes: number
  valoradas: number
  notificadas: number
  en_firme: number
  excluidas: number
  puede_cerrar: SN
  puede_reabrir?: SN
  total_count?: number
}

export const toCicloResumen = (r: CicloRow): CicloResumen => ({
  id: r.id,
  establecimiento: r.establecimiento ?? null,
  anio: r.anio,
  calendario: r.calendario,
  estado: r.estado,
  participantes: r.participantes,
  valoradas: r.valoradas,
  notificadas: r.notificadas,
  enFirme: r.en_firme,
  excluidas: r.excluidas,
  puedeCerrar: sn(r.puede_cerrar),
  puedeReabrir: sn(r.puede_reabrir),
})

export interface AvanceEtapaRow {
  id: number
  tipo: TipoEtapa
  etapa: string
  inicio: string
  fin: string
  estado: EstadoEtapa
  pendientes: number | null
}

export interface CicloDetalleRow {
  id: number
  tipo: "ESTABLECIMIENTO" | "RECTORES"
  establecimiento: string | null
  anio: number
  calendario: string
  estado: EstadoCiclo
  cronograma: string
  protocolo: string
  periodo_desde: string
  periodo_hasta: string
  etapas: AvanceEtapaRow[]
  por_estado: { estado: EstadoEvaluacion; cantidad: number }[]
  puede_cerrar: SN
  puede_reabrir: SN
  puede_ver_participantes: SN
  puede_gestionar_participantes: SN
}

const toAvanceEtapa = (r: AvanceEtapaRow): AvanceEtapa => ({
  id: r.id,
  tipo: r.tipo,
  nombre: r.etapa,
  inicio: r.inicio,
  fin: r.fin,
  estado: r.estado,
  pendientes: r.pendientes,
})

export const toCicloDetalle = (r: CicloDetalleRow): CicloDetalle => ({
  id: r.id,
  tipo: r.tipo,
  establecimiento: r.establecimiento,
  anio: r.anio,
  calendario: r.calendario,
  estado: r.estado,
  cronograma: r.cronograma,
  protocolo: r.protocolo,
  periodoDesde: r.periodo_desde,
  periodoHasta: r.periodo_hasta,
  etapas: r.etapas.map(toAvanceEtapa),
  porEstado: r.por_estado,
  puedeCerrar: sn(r.puede_cerrar),
  puedeReabrir: sn(r.puede_reabrir),
  puedeVerParticipantes: sn(r.puede_ver_participantes),
  puedeGestionarParticipantes: sn(r.puede_gestionar_participantes),
})

export interface CronogramaAperturaRow {
  anio: number
  calendario: string
  version: number
  publicado_el: string
  protocolo: string
  desde: string
}

const toCronogramaApertura = (r: CronogramaAperturaRow): CronogramaApertura => ({
  anio: r.anio,
  calendario: r.calendario,
  version: r.version,
  publicadoEl: r.publicado_el,
  protocolo: r.protocolo,
  desde: r.desde,
})

export interface AperturaCicloRow {
  establecimientos: { id: number; nombre: string }[]
  cronogramas: CronogramaAperturaRow[]
  existentes: { fk_establecimiento: number; anio: number; calendario: string }[]
  hoy: string
}

export const toAperturaCiclo = (r: AperturaCicloRow): AperturaCiclo => ({
  establecimientos: r.establecimientos,
  cronogramas: r.cronogramas.map(toCronogramaApertura),
  existentes: r.existentes.map((e) => ({ establecimientoId: e.fk_establecimiento, anio: e.anio, calendario: e.calendario })),
  hoy: r.hoy,
})

export interface ConteoCierreRow {
  sin_terminar: number
  en_firme: number
  por_estado: { estado: EstadoEvaluacion; cantidad: number }[]
}

export const toConteoCierre = (r: ConteoCierreRow): ConteoCierre => ({
  sinTerminar: r.sin_terminar,
  enFirme: r.en_firme,
  porEstado: r.por_estado,
})

export interface FuncionarioRow {
  id: number
  nombre: string
  tipo_documento: string
  documento: string
  cargo: string
}

const toFuncionario = (r: FuncionarioRow): FuncionarioRef => ({
  id: r.id,
  nombre: r.nombre,
  tipoDocumento: r.tipo_documento,
  documento: r.documento,
  cargo: r.cargo,
})

export interface ParticipanteRow {
  id_evaluacion: number
  funcionario: FuncionarioRow
  tipo_evaluado: TipoEvaluado
  condicion_vinculacion: string
  meses_acumulados: number
  elegible: SN
  estado: EstadoEvaluacion
  con_solicitud: SN
  puede_excluir: SN
  puede_reincorporar: SN
  puede_designar_apoyo: SN
  total_count?: number
}

export const toParticipante = (r: ParticipanteRow): Participante => ({
  idEvaluacion: r.id_evaluacion,
  funcionario: toFuncionario(r.funcionario),
  tipoEvaluado: r.tipo_evaluado,
  condicionVinculacion: r.condicion_vinculacion,
  mesesAcumulados: r.meses_acumulados,
  elegible: sn(r.elegible),
  estado: r.estado,
  conSolicitud: sn(r.con_solicitud),
  puedeExcluir: sn(r.puede_excluir),
  puedeReincorporar: sn(r.puede_reincorporar),
  puedeDesignarApoyo: sn(r.puede_designar_apoyo),
})

export interface ParticipanteDetalleRow extends ParticipanteRow {
  periodos: PeriodoServicio[]
  evaluador: string | null
  apoyos: { nombre: string; alcance: AlcanceApoyo }[]
  origen: "PROPUESTA" | "MANUAL"
  establecimiento: string
  historial: EventoParticipante[]
}

export const toParticipanteDetalle = (r: ParticipanteDetalleRow): ParticipanteDetalle => ({
  ...toParticipante(r),
  periodos: r.periodos,
  evaluador: r.evaluador,
  apoyos: r.apoyos,
  origen: r.origen,
  establecimiento: r.establecimiento,
  historial: r.historial,
})

export interface CalculoParticipanteRow {
  tipo_evaluado: TipoEvaluado | null
  meses_acumulados: number
  elegible: SN
}

export const toCalculoParticipante = (r: CalculoParticipanteRow): CalculoParticipante => ({
  tipoEvaluado: r.tipo_evaluado,
  mesesAcumulados: r.meses_acumulados,
  elegible: sn(r.elegible),
})

export const toPeriodosBody = (periodos: PeriodoServicio[]) => periodos.map((p) => ({ INICIO: p.inicio, FIN: p.fin, TIPO: p.tipo }))

/** Agregar participante (D.1.PAR.3). El back calcula tipo de evaluado, meses y elegibilidad. */
export interface AgregarParticipanteValores {
  funcionarioId: number
  condicionVinculacion: string
  motivo: string
  periodos: PeriodoServicio[]
}

export const toAgregarParticipanteBody = (v: AgregarParticipanteValores) => ({
  FK_FUNCIONARIO: v.funcionarioId,
  CONDICION_VINCULACION: v.condicionVinculacion,
  MOTIVO: v.motivo.trim(),
  PERIODOS: toPeriodosBody(v.periodos),
})

// --- Vista territorial (D.1.REC; contrato §3.3) -------------------------------------------------------------

export interface CicloRectoresRow {
  id: number
  anio: number
  calendario: string
  estado: EstadoCiclo
}

export const toCicloRectores = (r: CicloRectoresRow): CicloRectores => ({ ...r })

export interface EvaluacionRectorRow {
  id_evaluacion: number
  rector: string
  fk_establecimiento: number
  establecimiento: string
  fk_evaluador: number | null
  evaluador_rectores: string | null
  estado: EstadoEvaluacion
  total_count?: number
}

export const toEvaluacionRector = (r: EvaluacionRectorRow): EvaluacionRector => ({
  idEvaluacion: r.id_evaluacion,
  rector: r.rector,
  establecimientoId: r.fk_establecimiento,
  establecimiento: r.establecimiento,
  evaluadorId: r.fk_evaluador,
  evaluador: r.evaluador_rectores,
  estado: r.estado,
})

export interface AperturaCicloRectoresRow {
  cronogramas: CronogramaAperturaRow[]
  existentes: { anio: number; calendario: string }[]
  elegibles: number
  total: number
  hoy: string
}

export const toAperturaCicloRectores = (r: AperturaCicloRectoresRow): AperturaCicloRectores => ({
  cronogramas: r.cronogramas.map(toCronogramaApertura),
  existentes: r.existentes,
  elegibles: r.elegibles,
  total: r.total,
  hoy: r.hoy,
})

export type UsuarioTerritorialRow = UsuarioTerritorial

// --- Evaluaciones y ficha (D.2; contrato §4.1 a §4.5) -------------------------------------------------------

export interface PermisosEvaluacionRow {
  abrir_ficha: SN
  registrar_seguimiento: SN
  aportar_evidencia: SN
  registrar_valoracion: SN
  notificar: SN
  resolver_recurso: SN
  anular: SN
  reasignar_evaluador: SN
  anular_autoridad: SN
}

export interface EvaluacionRow {
  id: number
  funcionario: { nombre: string; tipo_documento: string; documento: string }
  tipo_evaluado: TipoEvaluado
  fk_ciclo: number
  ciclo: number
  establecimiento: string
  estado: EstadoEvaluacion
  etapa_actual: string | null
  limite: string | null
  pendientes: number
  con_solicitud: SN
  en_firme_desde: string | null
  funcion: FuncionEvaluacion | null
  puede: PermisosEvaluacionRow
  total_count?: number
}

export const toPermisosEvaluacion = (p: PermisosEvaluacionRow): PermisosEvaluacion => ({
  abrirFicha: sn(p.abrir_ficha),
  registrarSeguimiento: sn(p.registrar_seguimiento),
  aportarEvidencia: sn(p.aportar_evidencia),
  registrarValoracion: sn(p.registrar_valoracion),
  notificar: sn(p.notificar),
  resolverRecurso: sn(p.resolver_recurso),
  anular: sn(p.anular),
  reasignarEvaluador: sn(p.reasignar_evaluador),
  anularAutoridad: sn(p.anular_autoridad),
})

export const toEvaluacionResumen = (r: EvaluacionRow): EvaluacionResumen => ({
  id: r.id,
  funcionario: { nombre: r.funcionario.nombre, tipoDocumento: r.funcionario.tipo_documento, documento: r.funcionario.documento },
  tipoEvaluado: r.tipo_evaluado,
  cicloId: r.fk_ciclo,
  ciclo: r.ciclo,
  establecimiento: r.establecimiento,
  estado: r.estado,
  etapaActual: r.etapa_actual,
  limite: r.limite,
  pendientes: r.pendientes,
  conSolicitud: sn(r.con_solicitud),
  enFirmeDesde: r.en_firme_desde,
  funcion: r.funcion,
  puede: toPermisosEvaluacion(r.puede),
})

export interface PermisosFichaRow {
  proponer_compromiso: SN
  aportar_evidencia: SN
  registrar_seguimiento: SN
  observar_seguimiento: SN
  registrar_valoracion: SN
  notificar: SN
  anular: SN
  descargar_protocolo: SN
}

export interface FichaEvaluacionRow {
  id: number
  fk_ciclo: number
  ciclo: number
  establecimiento: string
  estado: EstadoEvaluacion
  funcion: FuncionEvaluacion
  persona: string
  evaluado: { nombre: string; tipo_documento: string; documento: string; tipo_evaluado: TipoEvaluado }
  evaluador: { nombre: string; cargo: string } | null
  apoyos: { nombre: string; cargo: string }[]
  etapa_actual: { nombre: string; hasta: string } | null
  pendientes: { cantidad: number; detalle: string | null }
  con_solicitud: SN
  plan_anterior: {
    ciclo: number
    nivel: string
    estado_plan: string
    acciones: { competencia: string; accion: string; fecha_limite: string; estado: string }[]
  } | null
  rango_ciclo: { desde: string; hasta: string }
  hoy: string
  pestanas: PestanaFicha[]
  puede: PermisosFichaRow
}

export const toFichaEvaluacion = (r: FichaEvaluacionRow): FichaEvaluacion => ({
  id: r.id,
  cicloId: r.fk_ciclo,
  ciclo: r.ciclo,
  establecimiento: r.establecimiento,
  estado: r.estado,
  funcion: r.funcion,
  persona: r.persona,
  evaluado: {
    nombre: r.evaluado.nombre,
    tipoDocumento: r.evaluado.tipo_documento,
    documento: r.evaluado.documento,
    tipoEvaluado: r.evaluado.tipo_evaluado,
  },
  evaluador: r.evaluador,
  apoyos: r.apoyos ?? [],
  etapaActual: r.etapa_actual,
  pendientes: r.pendientes,
  conSolicitud: sn(r.con_solicitud),
  planAnterior: r.plan_anterior
    ? {
        ciclo: r.plan_anterior.ciclo,
        nivel: r.plan_anterior.nivel,
        estadoPlan: r.plan_anterior.estado_plan,
        acciones: r.plan_anterior.acciones.map((a) => ({
          competencia: a.competencia,
          accion: a.accion,
          fechaLimite: a.fecha_limite,
          estado: a.estado,
        })),
      }
    : null,
  rangoCiclo: r.rango_ciclo,
  hoy: r.hoy,
  pestanas: r.pestanas,
  puede: {
    proponerCompromiso: sn(r.puede.proponer_compromiso),
    aportarEvidencia: sn(r.puede.aportar_evidencia),
    registrarSeguimiento: sn(r.puede.registrar_seguimiento),
    observarSeguimiento: sn(r.puede.observar_seguimiento),
    registrarValoracion: sn(r.puede.registrar_valoracion),
    notificar: sn(r.puede.notificar),
    anular: sn(r.puede.anular),
    descargarProtocolo: sn(r.puede.descargar_protocolo),
  },
})

export interface AutoriaRow {
  nombre: string
  funcion: FuncionEvaluacion
}

export interface CompromisoRow {
  id: number
  fk_competencia: number
  competencia: string
  compromiso: string
  evidencia_esperada: string
  fecha_revision: string | null
  propuesto_por: AutoriaRow
  estado: EstadoCompromiso
  observaciones: string | null
  puede_decidir: SN
}

export const toCompromiso = (r: CompromisoRow): Compromiso => ({
  id: r.id,
  competenciaId: r.fk_competencia,
  competencia: r.competencia,
  compromiso: r.compromiso,
  evidenciaEsperada: r.evidencia_esperada,
  fechaRevision: r.fecha_revision,
  propuestoPor: r.propuesto_por,
  estado: r.estado,
  observaciones: r.observaciones,
  puedeDecidir: sn(r.puede_decidir),
})

export interface CompetenciaEvaluacionRow {
  id: number
  nombre: string
  tipo: TipoCompetencia
  area_gestion: string | null
}

export const toCompetenciaEvaluacion = (r: CompetenciaEvaluacionRow): CompetenciaEvaluacion => ({
  id: r.id,
  nombre: r.nombre,
  tipo: r.tipo,
  areaGestion: r.area_gestion,
})

export interface EvidenciaRow {
  id: number
  fecha: string
  tipo: string
  competencias: { id: number; nombre: string }[]
  descripcion: string
  aportada_por: AutoriaRow
  archivos: ArchivoEvidencia[]
  puede_retirar: SN
}

export const toEvidencia = (r: EvidenciaRow): Evidencia => ({
  id: r.id,
  fecha: r.fecha,
  tipo: r.tipo,
  competencias: r.competencias,
  descripcion: r.descripcion,
  aportadaPor: r.aportada_por,
  archivos: r.archivos ?? [],
  puedeRetirar: sn(r.puede_retirar),
})

export interface SeguimientoRow {
  id: number
  fk_etapa: number
  etapa: string
  inicio: string
  hasta: string
  registrado: SN
  fecha: string | null
  observaciones_evaluador: string | null
  acuerdos: string | null
  observaciones_apoyo: string | null
  fecha_apoyo: string | null
  observaciones_evaluado: string | null
  observaciones_evaluado_hasta: string
  puede_registrar: SN
  puede_observar_apoyo: SN
  puede_observar_evaluado: SN
}

export const toSeguimiento = (r: SeguimientoRow): Seguimiento => ({
  id: r.id,
  etapaId: r.fk_etapa,
  etapa: r.etapa,
  inicio: r.inicio,
  hasta: r.hasta,
  registrado: sn(r.registrado),
  fecha: r.fecha,
  observacionesEvaluador: r.observaciones_evaluador,
  acuerdos: r.acuerdos,
  observacionesApoyo: r.observaciones_apoyo,
  fechaApoyo: r.fecha_apoyo,
  observacionesEvaluado: r.observaciones_evaluado,
  observacionesEvaluadoHasta: r.observaciones_evaluado_hasta,
  puedeRegistrar: sn(r.puede_registrar),
  puedeObservarApoyo: sn(r.puede_observar_apoyo),
  puedeObservarEvaluado: sn(r.puede_observar_evaluado),
})

export type EvaluadorCandidatoRow = EvaluadorCandidato

// --- Valoración, preliminar, notificación y plan (D.2.FIC.5 a 20; contrato §4.6 a §4.9) ---------------------

export interface CompetenciaValoradaRow {
  id: number
  nombre: string
  tipo: TipoCompetencia
  area_gestion: string | null
  peso_relativo: number
  puntaje: number | null
  sustento: string | null
  evidencias: EvidenciaAsociada[]
  nivel: NivelDesempeno | null
}

export interface ValoracionRow {
  id: number
  nombre: string
  tipo: TipoValoracion
  peso: number
  estado: EstadoValoracion
  inicio: string
  fin: string
  registrada_el: string | null
  competencias: CompetenciaValoradaRow[]
  promedio_funcional: number | null
  promedio_comportamental: number | null
  calificacion: number | null
  nivel: NivelDesempeno | null
  observaciones_generales: string | null
  puede_editar: SN
  puede_registrar: SN
  motivo_no_registra: string | null
  base_preliminar: { autor: string; copiada_el: string } | null
}

export interface ValoracionesRow {
  valoraciones: ValoracionRow[]
  calificacion_final: number | null
  nivel: NivelDesempeno | null
  reservada: SN
}

const toCompetenciaValorada = (c: CompetenciaValoradaRow): CompetenciaValorada => ({
  id: c.id,
  nombre: c.nombre,
  tipo: c.tipo,
  areaGestion: c.area_gestion,
  pesoRelativo: c.peso_relativo,
  puntaje: c.puntaje,
  sustento: c.sustento ?? "",
  evidencias: c.evidencias ?? [],
  nivel: c.nivel,
})

export const toValoracion = (v: ValoracionRow): Valoracion => ({
  id: v.id,
  nombre: v.nombre,
  tipo: v.tipo,
  peso: v.peso,
  estado: v.estado,
  inicio: v.inicio,
  fin: v.fin,
  registradaEl: v.registrada_el,
  competencias: v.competencias.map(toCompetenciaValorada),
  promedioFuncional: v.promedio_funcional,
  promedioComportamental: v.promedio_comportamental,
  calificacion: v.calificacion,
  nivel: v.nivel,
  observacionesGenerales: v.observaciones_generales,
  puedeEditar: sn(v.puede_editar),
  puedeRegistrar: sn(v.puede_registrar),
  motivoNoRegistra: v.motivo_no_registra,
  basePreliminar: v.base_preliminar ? { autor: v.base_preliminar.autor, copiadaEl: v.base_preliminar.copiada_el } : null,
})

export const toValoracionesEvaluacion = (r: ValoracionesRow): ValoracionesEvaluacion => ({
  valoraciones: (r.valoraciones ?? []).map(toValoracion),
  calificacionFinal: r.calificacion_final,
  nivel: r.nivel,
  reservada: sn(r.reservada),
})

/** Una competencia del borrador o de la preliminar, tal como se manda. */
export interface CompetenciaBorradorBody {
  FK_COMPETENCIA: number
  PUNTAJE: number | null
  SUSTENTO: string
  EVIDENCIAS: number[]
}

export interface RegistroValoracionRow {
  id: number
  estado_evaluacion: EstadoEvaluacion
  nivel: NivelDesempeno | null
  aviso_consecutiva: SN
  ciclos_consecutivos: number[]
}

export const toResultadoRegistro = (r: RegistroValoracionRow): ResultadoRegistroValoracion => ({
  id: r.id,
  estadoEvaluacion: r.estado_evaluacion,
  nivel: r.nivel,
  avisoConsecutiva: sn(r.aviso_consecutiva),
  ciclosConsecutivos: r.ciclos_consecutivos ?? [],
})

export interface CompetenciaPreliminarRow {
  id: number
  nombre: string
  tipo: TipoCompetencia
  area_gestion: string | null
  puntaje_sugerido: number | null
  sustento: string | null
  evidencias: EvidenciaAsociada[]
}

export interface PreliminarRow {
  estado: "BORRADOR" | "ENVIADA" | null
  autor: string | null
  enviada_el: string | null
  cambios_sin_enviar: SN
  competencias: CompetenciaPreliminarRow[]
  puede_editar: SN
  puede_enviar: SN
  puede_usar_como_base: SN
  fk_valoracion_destino: number | null
  motivo_no_usa: string | null
}

export const toValoracionPreliminar = (r: PreliminarRow): ValoracionPreliminar => ({
  estado: r.estado,
  autor: r.autor,
  enviadaEl: r.enviada_el,
  cambiosSinEnviar: sn(r.cambios_sin_enviar),
  competencias: (r.competencias ?? []).map(
    (c): CompetenciaPreliminar => ({
      id: c.id,
      nombre: c.nombre,
      tipo: c.tipo,
      areaGestion: c.area_gestion,
      puntajeSugerido: c.puntaje_sugerido,
      sustento: c.sustento ?? "",
      evidencias: c.evidencias ?? [],
    }),
  ),
  puedeEditar: sn(r.puede_editar),
  puedeEnviar: sn(r.puede_enviar),
  puedeUsarComoBase: sn(r.puede_usar_como_base),
  valoracionDestinoId: r.fk_valoracion_destino,
  motivoNoUsa: r.motivo_no_usa,
})

export interface NotificacionRegistradaRow {
  id: number
  tipo: TipoNotificacion
  registrada_el: string
  fecha_hora: string | null
  lugar: string | null
  asistio: SN | null
  fijacion: string | null
  desfijacion: string | null
  enviada_el: string | null
  correo: string | null
  abierta_el: string | null
}

export interface NotificacionRow {
  electronica_autorizada: SN
  autorizada_el: string | null
  correo: string | null
  dias_fijacion_edicto: number
  dias_abrir_electronica: number
  registrada: NotificacionRegistradaRow | null
  notificada_el: string | null
  recurso_hasta: string | null
  protocolo_firmado: { id: number | null; nombre: string } | null
  puede_notificar: SN
  motivo_no_notifica: string | null
  puede_registrar_asistencia: SN
  puede_cargar_protocolo: SN
  desfijacion: string | null
}

const toNotificacionRegistrada = (r: NotificacionRegistradaRow): NotificacionRegistrada => ({
  id: r.id,
  tipo: r.tipo,
  registradaEl: r.registrada_el,
  fechaHora: r.fecha_hora,
  lugar: r.lugar,
  asistio: r.asistio == null ? null : sn(r.asistio),
  fijacion: r.fijacion,
  desfijacion: r.desfijacion,
  enviadaEl: r.enviada_el,
  correo: r.correo,
  abiertaEl: r.abierta_el,
})

export const toNotificacion = (r: NotificacionRow): NotificacionEvaluacion => ({
  electronicaAutorizada: sn(r.electronica_autorizada),
  autorizadaEl: r.autorizada_el,
  correo: r.correo,
  diasFijacionEdicto: r.dias_fijacion_edicto,
  diasAbrirElectronica: r.dias_abrir_electronica,
  registrada: r.registrada ? toNotificacionRegistrada(r.registrada) : null,
  notificadaEl: r.notificada_el,
  recursoHasta: r.recurso_hasta,
  protocoloFirmado: r.protocolo_firmado,
  puedeNotificar: sn(r.puede_notificar),
  motivoNoNotifica: r.motivo_no_notifica,
  puedeRegistrarAsistencia: sn(r.puede_registrar_asistencia),
  puedeCargarProtocolo: sn(r.puede_cargar_protocolo),
  desfijacion: r.desfijacion,
})

export interface AccionPlanRow {
  id: number
  fk_competencia: number
  competencia: string
  accion: string
  responsable: string
  fecha_limite: string
  concertacion: ConcertacionAccion
  estado: EstadoAccionPlan
  observaciones: string | null
  creada: string
  avances: { fecha: string; estado: EstadoAccionPlan; avance: string; por: AutoriaRow }[]
  puede_registrar_avance: SN
  puede_decidir: SN
  puede_reproponer?: SN
}

export interface PlanRow {
  estado: EstadoPlan | null
  obligatorio: SN
  fecha_minima: string
  acciones: AccionPlanRow[]
  puede_proponer: SN
  puede_cerrar: SN
  motivo_no_cierra: string | null
}

export const toAccionPlan = (a: AccionPlanRow): AccionPlan => ({
  id: a.id,
  competenciaId: a.fk_competencia,
  competencia: a.competencia,
  accion: a.accion,
  responsable: a.responsable,
  fechaLimite: a.fecha_limite,
  concertacion: a.concertacion,
  estado: a.estado,
  observaciones: a.observaciones,
  creada: a.creada,
  avances: (a.avances ?? []).map((x): AvanceAccion => ({ fecha: x.fecha, estado: x.estado, avance: x.avance, por: x.por })),
  puedeRegistrarAvance: sn(a.puede_registrar_avance),
  puedeDecidir: sn(a.puede_decidir),
  puedeReproponer: sn(a.puede_reproponer ?? "N"),
})

export const toPlanDesarrollo = (r: PlanRow): PlanDesarrollo => ({
  estado: r.estado,
  obligatorio: sn(r.obligatorio),
  fechaMinima: r.fecha_minima,
  acciones: (r.acciones ?? []).map(toAccionPlan),
  puedeProponer: sn(r.puede_proponer),
  puedeCerrar: sn(r.puede_cerrar),
  motivoNoCierra: r.motivo_no_cierra,
})

// --- Mi evaluación (D.6; contrato §7) ---------------------------------------------------------------------------

export interface MiEvaluacionRow extends Omit<FichaEvaluacionRow, "puede"> {
  autoriza_notificacion_electronica: SN
  autorizada_el: string | null
  correo: string | null
  notificada_el: string | null
  recurso_hasta: string | null
  en_firme_desde: string | null
  /** Solo desde Notificada (Regla 18); antes, null. */
  resultado: {
    calificacion_final: number | null
    nivel: NivelDesempeno | null
    promedio_funcional: number | null
    promedio_comportamental: number | null
  } | null
  resumen_seguimientos: string
  resumen_compromisos: string
  tipos_recurso: TipoRecurso[]
  recurso_presentado: { id?: number; tipo: TipoRecurso; presentado: string; resolver_hasta: string } | null
  /** Fase 5: el último recurso resuelto (sin calificaciones). */
  recurso_resuelto?: { id: number; tipo: TipoRecurso; resuelto: string; decision: "CONFIRMA" | "MODIFICA" } | null
  solicitud_presentada_el: string | null
  evaluacion_solicitada_el: string | null
  dias_resolver_recursos?: number | null
  puede: PermisosFichaRow & { presentar_recurso: SN; recusar: SN; solicitar_evaluacion: SN; autorizar_notificacion: SN }
  motivos: { presentar_recurso: string | null; recusar: string | null; solicitar_evaluacion: string | null }
}

export const toMiEvaluacion = (r: MiEvaluacionRow): MiEvaluacion => ({
  ficha: toFichaEvaluacion(r),
  autorizaNotificacionElectronica: sn(r.autoriza_notificacion_electronica),
  autorizadaEl: r.autorizada_el,
  correo: r.correo,
  notificadaEl: r.notificada_el,
  recursoHasta: r.recurso_hasta,
  enFirmeDesde: r.en_firme_desde,
  resultado: r.resultado
    ? {
        calificacionFinal: r.resultado.calificacion_final,
        nivel: r.resultado.nivel,
        promedioFuncional: r.resultado.promedio_funcional,
        promedioComportamental: r.resultado.promedio_comportamental,
      }
    : null,
  resumenSeguimientos: r.resumen_seguimientos,
  resumenCompromisos: r.resumen_compromisos,
  tiposRecurso: r.tipos_recurso ?? [],
  recursoPresentado: r.recurso_presentado
    ? {
        id: r.recurso_presentado.id ?? null,
        tipo: r.recurso_presentado.tipo,
        presentado: r.recurso_presentado.presentado,
        resolverHasta: r.recurso_presentado.resolver_hasta,
      }
    : null,
  recursoResuelto: r.recurso_resuelto ?? null,
  solicitudPresentadaEl: r.solicitud_presentada_el,
  evaluacionSolicitadaEl: r.evaluacion_solicitada_el,
  diasResolverRecursos: r.dias_resolver_recursos ?? null,
  puede: {
    presentarRecurso: sn(r.puede.presentar_recurso),
    recusar: sn(r.puede.recusar),
    solicitarEvaluacion: sn(r.puede.solicitar_evaluacion),
    autorizarNotificacion: sn(r.puede.autorizar_notificacion),
  },
  motivos: {
    presentarRecurso: r.motivos?.presentar_recurso ?? null,
    recusar: r.motivos?.recusar ?? null,
    solicitarEvaluacion: r.motivos?.solicitar_evaluacion ?? null,
  },
})

/** Fila de `GET /mi-evaluacion/anteriores` (D.6.MIE.11). Sin puntajes. */
export interface EvaluacionAnteriorRow {
  id: number
  ciclo: number
  establecimiento: string
  en_firme_desde: string | null
  nivel: NivelDesempeno | null
  /** Id del PDF del protocolo definitivo en el file-service (null en los datos de prueba: se genera por el reporting-service). */
  fk_protocolo_pdf: number | null
  total_count?: number
}

export const toEvaluacionAnterior = (r: EvaluacionAnteriorRow): EvaluacionAnterior => ({
  id: r.id,
  ciclo: r.ciclo,
  establecimiento: r.establecimiento,
  enFirmeDesde: r.en_firme_desde,
  nivel: r.nivel,
})

// --- Recursos y solicitudes sobre el evaluador (D.3; contrato §5) -----------------------------------------------

/** Fila de `POST /recursos/query` (D.3.REC.1). Sin calificaciones (Regla 3). */
export interface RecursoRow {
  id: number
  fk_evaluacion: number
  evaluado: string
  tipo: TipoRecurso
  presentado: string
  resuelve: ResuelveRecurso
  estado: EstadoRecurso
  plazo_vencido: SN
  funcion: FuncionRecurso
  puede_resolver: SN
  motivo_no_resuelve: string | null
  total_count?: number
}

export const toRecursoResumen = (r: RecursoRow): RecursoResumen => ({
  id: r.id,
  evaluacionId: r.fk_evaluacion,
  evaluado: r.evaluado,
  tipo: r.tipo,
  presentado: r.presentado,
  resuelve: r.resuelve,
  estado: r.estado,
  plazoVencido: sn(r.plazo_vencido),
  funcion: r.funcion,
  puedeResolver: sn(r.puede_resolver),
  motivoNoResuelve: r.motivo_no_resuelve ?? null,
})

export interface VersionValoracionRow {
  version: number
  origen: "REGISTRADA" | "AJUSTADA"
  fecha: string
  valoraciones: { nombre: string; peso: number; calificacion: number | null }[]
  calificacion_final: number | null
  nivel: NivelDesempeno | null
  vigente: SN
}

export interface ValoracionRecursoRow {
  id: number
  nombre: string
  peso: number
  calificacion: number | null
  competencias: { id: number; nombre: string; tipo: TipoCompetencia; area_gestion: string | null; peso: number; puntaje: number | null }[]
}

/** `GET /recursos/:id` (D.3.REC.2 y 5): `valoraciones` y `versiones` llegan en null a quien no puede verlas (Regla 3). */
export interface RecursoDetalleRow {
  id: number
  fk_evaluacion: number
  evaluado: string
  tipo_evaluado: TipoEvaluado
  ciclo: number
  tipo: TipoRecurso
  presentado: string
  motivos: string
  soportes: { id: number | null; nombre: string }[]
  resuelve: ResuelveRecurso
  /** «Martha López (evaluador)». */
  resuelve_por: string | null
  resolver_hasta: string | null
  estado: EstadoRecurso
  plazo_vencido: SN
  decision: DecisionRecurso | null
  motivacion: string | null
  /** Fecha y hora de la resolución. */
  resuelto: string | null
  con_calificaciones: SN
  versiones: VersionValoracionRow[] | null
  valoraciones: ValoracionRecursoRow[] | null
  puede_resolver: SN
  funcion: FuncionRecurso
}

const toVersionValoracion = (v: VersionValoracionRow): VersionValoracion => ({
  version: v.version,
  origen: v.origen,
  fecha: v.fecha,
  valoraciones: v.valoraciones,
  calificacionFinal: v.calificacion_final,
  nivel: v.nivel,
  vigente: sn(v.vigente),
})

export const toRecursoDetalle = (r: RecursoDetalleRow): RecursoDetalle => ({
  id: r.id,
  evaluacionId: r.fk_evaluacion,
  evaluado: r.evaluado,
  tipoEvaluado: r.tipo_evaluado,
  ciclo: r.ciclo,
  tipo: r.tipo,
  presentado: r.presentado,
  motivos: r.motivos,
  soportes: r.soportes ?? [],
  resuelve: r.resuelve,
  resuelvePor: r.resuelve_por,
  resolverHasta: r.resolver_hasta,
  estado: r.estado,
  plazoVencido: sn(r.plazo_vencido),
  decision: r.decision,
  motivacion: r.motivacion,
  resuelto: r.resuelto,
  conCalificaciones: sn(r.con_calificaciones),
  versiones: r.versiones ? r.versiones.map(toVersionValoracion) : null,
  valoraciones: r.valoraciones
    ? r.valoraciones.map((v) => ({
        id: v.id,
        nombre: v.nombre,
        peso: v.peso,
        calificacion: v.calificacion,
        competencias: v.competencias.map((c) => ({ id: c.id, nombre: c.nombre, tipo: c.tipo, areaGestion: c.area_gestion, peso: c.peso, puntaje: c.puntaje })),
      }))
    : null,
  puedeResolver: sn(r.puede_resolver),
  funcion: r.funcion,
})

/** Respuesta de `PUT /recursos/:id/resolver`. */
export interface ResultadoResolucionRow {
  id: number
  estado_evaluacion: EstadoEvaluacion
  aviso: string
}

export const toResultadoResolucion = (r: ResultadoResolucionRow): ResultadoResolucion => ({
  id: r.id,
  estadoEvaluacion: r.estado_evaluacion,
  aviso: r.aviso,
})

/** Fila de `POST /solicitudes/query` (D.3.SOL.1). */
export interface SolicitudRow {
  id: number
  fk_evaluacion: number
  evaluado: string
  /** null cuando quien consulta es el evaluador. */
  evaluador: string | null
  tipo: TipoSolicitud
  presentada: string
  estado: EstadoSolicitud
  funcion: FuncionRecurso
  puede_decidir: SN
  motivo_no_decide: string | null
  total_count?: number
}

export const toSolicitudResumen = (r: SolicitudRow): SolicitudResumen => ({
  id: r.id,
  evaluacionId: r.fk_evaluacion,
  evaluado: r.evaluado,
  evaluador: r.evaluador,
  tipo: r.tipo,
  presentada: r.presentada,
  estado: r.estado,
  funcion: r.funcion,
  puedeDecidir: sn(r.puede_decidir),
  motivoNoDecide: r.motivo_no_decide ?? null,
})

/** `GET /solicitudes/:id` (Ver detalle y Decidir, D.3.SOL.2). */
export interface SolicitudDetalleRow extends SolicitudRow {
  causal: string
  soportes: { id: number | null; nombre: string }[]
  presentada_por: { nombre: string; funcion: FuncionEvaluacion }
  decision: {
    decision: DecisionSolicitud
    sustituto: string | null
    motivacion: string
    decidida_el: string
    por: string
  } | null
}

export const toSolicitudDetalle = (r: SolicitudDetalleRow): SolicitudDetalle => ({
  ...toSolicitudResumen(r),
  causal: r.causal,
  soportes: r.soportes ?? [],
  presentadaPor: r.presentada_por,
  decision: r.decision
    ? {
        decision: r.decision.decision,
        sustituto: r.decision.sustituto,
        motivacion: r.decision.motivacion,
        decididaEl: r.decision.decidida_el,
        por: r.decision.por,
      }
    : null,
})

/** `GET /solicitudes/evaluaciones-impedimento` (D.3.SOL.3): las evaluaciones a cargo de quien consulta. */
export interface EvaluacionImpedimentoRow {
  id: number
  evaluado: string
  tipo_evaluado: TipoEvaluado
  ciclo: number
}

export const toEvaluacionImpedimento = (r: EvaluacionImpedimentoRow): EvaluacionImpedimento => ({
  id: r.id,
  evaluado: r.evaluado,
  tipoEvaluado: r.tipo_evaluado,
  ciclo: r.ciclo,
})

/** `GET /solicitudes/:id/sustitutos` (D.3.SOL.2). */
export type SustitutoRow = SustitutoCandidato

// --- Consolidado (D.4; contrato §6) ------------------------------------------------------------------------------

/** `POST /consolidado/avance` (D.4.CON.1). */
export interface AvanceConsolidadoRow {
  establecimiento_id: number
  establecimiento: string
  ciclo_id: number
  ciclo: number
  en_seguimiento: number
  valoradas: number
  notificadas: number
  en_recurso: number
  en_firme: number
  excluidas: number
  total_count: number
}

export const toAvanceConsolidado = (r: AvanceConsolidadoRow): AvanceConsolidado => ({
  establecimientoId: r.establecimiento_id,
  establecimiento: r.establecimiento,
  cicloId: r.ciclo_id,
  ciclo: r.ciclo,
  enSeguimiento: r.en_seguimiento,
  valoradas: r.valoradas,
  notificadas: r.notificadas,
  enRecurso: r.en_recurso,
  enFirme: r.en_firme,
  excluidas: r.excluidas,
})

/** `POST /consolidado/resultados` (D.4.CON.2): las celdas reservadas llegan en null (Regla 31). */
export interface ResultadoConsolidadoRow {
  grupo: string
  en_firme: number
  sobresaliente: number | null
  satisfactorio: number | null
  no_satisfactorio: number | null
  reservadas: CeldaReservada[]
  grupo_minimo: number
  total_count: number
}

export interface OpcionesExportacionRow {
  ciclos: number[] | null
  establecimientos: { id: number; nombre: string }[] | null
  grupo_minimo: number
}

export const toOpcionesExportacion = (r: OpcionesExportacionRow): OpcionesExportacion => ({
  ciclos: r.ciclos ?? [],
  establecimientos: r.establecimientos ?? [],
  grupoMinimo: r.grupo_minimo,
})

export interface FilaExportacionRow extends Omit<ResultadoConsolidadoRow, "total_count"> {
  ciclo: number
  codigo_dane: string | null
  establecimiento: string
}

export const toFilaExportacion = (r: FilaExportacionRow): FilaExportacion => ({
  ...toResultadoConsolidado({ ...r, total_count: 0 }),
  ciclo: r.ciclo,
  codigoDane: r.codigo_dane,
  establecimiento: r.establecimiento,
})

export const toResultadoConsolidado = (r: ResultadoConsolidadoRow): ResultadoConsolidado => ({
  grupo: r.grupo,
  enFirme: r.en_firme,
  sobresaliente: r.sobresaliente,
  satisfactorio: r.satisfactorio,
  noSatisfactorio: r.no_satisfactorio,
  reservadas: r.reservadas ?? [],
  grupoMinimo: r.grupo_minimo,
})

export interface EvidenciaSistemaRow {
  disponible: boolean
  periodo: string | null
  indicadores: EvidenciaSistema["indicadores"] | null
  decision: EvidenciaSistema["decision"]
  descripcion_sugerida: string | null
  puede_decidir: boolean
}

export const toEvidenciaSistema = (r: EvidenciaSistemaRow): EvidenciaSistema => ({
  disponible: r.disponible,
  periodo: r.periodo,
  indicadores: r.indicadores ?? [],
  decision: r.decision,
  descripcionSugerida: r.descripcion_sugerida,
  puedeDecidir: r.puede_decidir,
})
