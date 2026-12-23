import type {
  CiclosParams,
  ConsolidadoParams,
  EncuestasCicloParams,
  ExportacionParams,
  ResultadosConsolidadoParams,
  EvaluacionesParams,
  ParticipantesParams,
  ProtocolosParams,
  RectoresParams,
  RecursosParams,
  SolicitudesParams,
} from "@/features/evaluacion-desempeno/api/types"

const all = ["evaluacion-desempeno"] as const
const configuracion = [...all, "configuracion"] as const
const protocolos = [...configuracion, "protocolos"] as const
const ciclos = [...all, "ciclos"] as const
const ciclo = (id: number | "none") => [...ciclos, "detalle", id] as const
const rectores = [...ciclos, "rectores"] as const
const evaluaciones = [...all, "evaluaciones"] as const
const evaluacion = (id: number | "none") => [...evaluaciones, "detalle", id] as const
const recursos = [...all, "recursos"] as const
const solicitudes = [...all, "solicitudes"] as const
const consolidado = [...all, "consolidado"] as const

/** Única fuente de las keys del módulo (CLAUDE.md §7): cada nivel extiende al anterior. */
export const desempenoKeys = {
  all,
  contexto: [...all, "contexto"] as const,
  configuracion,
  protocolos: {
    all: protocolos,
    lista: (params: ProtocolosParams) => [...protocolos, "lista", params] as const,
    detalle: (id: number | "none") => [...protocolos, "detalle", id] as const,
  },
  cronograma: (anio: number, calendario: string) => [...configuracion, "cronograma", anio, calendario] as const,
  parametros: [...configuracion, "parametros"] as const,
  /**
   * Ciclos y participantes (D.1). Todo cuelga de `ciclos.all`: abrir, cerrar o reabrir un ciclo y cualquier cambio de
   * participantes cambian las cantidades de los listados, así que se invalida el prefijo entero.
   */
  ciclos: {
    all: ciclos,
    lista: (params: CiclosParams) => [...ciclos, "lista", params] as const,
    establecimientos: (params: CiclosParams) => [...ciclos, "establecimientos", params] as const,
    apertura: [...ciclos, "apertura"] as const,
    detalle: ciclo,
    cierre: (id: number | "none") => [...ciclo(id), "cierre"] as const,
    participantes: (id: number | "none", params: ParticipantesParams) => [...ciclo(id), "participantes", params] as const,
    participante: (id: number | "none", idEvaluacion: number | "none") => [...ciclo(id), "participante", idEvaluacion] as const,
    candidatos: (id: number | "none") => [...ciclo(id), "candidatos"] as const,
    candidatosApoyo: (id: number | "none") => [...ciclo(id), "candidatos-apoyo"] as const,
    sedesJornadasApoyo: (id: number | "none") => [...ciclo(id), "sedes-jornadas-apoyo"] as const,
    rectores: {
      all: rectores,
      actual: [...rectores, "actual"] as const,
      lista: (cicloId: number | "none", params: RectoresParams) => [...rectores, "lista", cicloId, params] as const,
      apertura: [...rectores, "apertura"] as const,
      evaluadores: (id: number | "none") => [...rectores, "evaluadores", id] as const,
    },
    usuariosTerritoriales: [...ciclos, "usuarios-territoriales"] as const,
  },
  /**
   * Evaluaciones y ficha (D.2). Lo de la ficha cuelga de `detalle(id)`: invalidar el detalle refresca el resumen
   * (pendientes, etapa actual) y sus pestañas. Las escrituras de la ficha invalidan `evaluaciones.all`, porque
   * cambian los pendientes del listado.
   */
  evaluaciones: {
    all: evaluaciones,
    lista: (params: EvaluacionesParams) => [...evaluaciones, "lista", params] as const,
    detalle: evaluacion,
    competencias: (id: number | "none") => [...evaluacion(id), "competencias"] as const,
    compromisos: (id: number | "none") => [...evaluacion(id), "compromisos"] as const,
    evidencias: (id: number | "none") => [...evaluacion(id), "evidencias"] as const,
    seguimientos: (id: number | "none") => [...evaluacion(id), "seguimientos"] as const,
    candidatosEvaluador: (id: number | "none") => [...evaluacion(id), "candidatos-evaluador"] as const,
    // Parte 3b (D.2.FIC.5 a 20): todo cuelga del detalle, así una escritura que cambia el estado refresca la ficha.
    valoraciones: (id: number | "none") => [...evaluacion(id), "valoraciones"] as const,
    preliminar: (id: number | "none") => [...evaluacion(id), "preliminar"] as const,
    notificacion: (id: number | "none") => [...evaluacion(id), "notificacion"] as const,
    desfijacion: (id: number | "none", fijacion: string) => [...evaluacion(id), "notificacion", "desfijacion", fijacion] as const,
    plan: (id: number | "none") => [...evaluacion(id), "plan"] as const,
    // Mi evaluación (D.6): cuelga de `evaluaciones.all`, así las escrituras de la ficha (compromisos, evidencias,
    // observaciones) también refrescan su resumen («1 concertado, 1 por aceptar»).
    miEvaluacion: [...evaluaciones, "mi-evaluacion"] as const,
    anteriores: [...evaluaciones, "mi-evaluacion", "anteriores"] as const,
    evidenciaSistema: [...evaluaciones, "mi-evaluacion", "evidencia-sistema"] as const,
    // Etapa 2 (D.7.OBS y D.7.ENC.5): la pauta entra a la carpeta, así que cuelga del detalle como las evidencias.
    pautaFormulario: (id: number | "none") => [...evaluacion(id), "pauta-formulario"] as const,
    pautas: (id: number | "none") => [...evaluacion(id), "pautas"] as const,
    resumenesSistema: (id: number) => [...evaluacion(id), "resumenes-sistema"] as const,
    encuestas: (id: number | "none") => [...evaluacion(id), "encuestas"] as const,
  },
  /** Encuestas del ciclo (D.7.ENC.1 y 2): aplicar una invalida el prefijo del ciclo. */
  encuestasCiclo: {
    all: (cicloId: number | "none") => [...ciclo(cicloId), "encuestas"] as const,
    lista: (cicloId: number | "none", params: EncuestasCicloParams) => [...ciclo(cicloId), "encuestas", "lista", params] as const,
    opciones: (cicloId: number | "none") => [...ciclo(cicloId), "encuestas", "opciones"] as const,
  },
  /**
   * Recursos y solicitudes sobre el evaluador (D.3). Resolver un recurso o decidir una solicitud cambia el estado, la
   * marca o el evaluador de la evaluación: sus mutaciones invalidan `all` (listados, ficha, Mi evaluación y ciclos).
   */
  recursos: {
    all: recursos,
    lista: (params: RecursosParams) => [...recursos, "lista", params] as const,
    detalle: (id: number | "none") => [...recursos, "detalle", id] as const,
  },
  solicitudes: {
    all: solicitudes,
    lista: (params: SolicitudesParams) => [...solicitudes, "lista", params] as const,
    detalle: (id: number | "none") => [...solicitudes, "detalle", id] as const,
    sustitutos: (id: number | "none") => [...solicitudes, "detalle", id, "sustitutos"] as const,
    evaluacionesImpedimento: [...solicitudes, "evaluaciones-impedimento"] as const,
  },
  /** Consolidado (D.4): solo lectura; cuenta las evaluaciones, así que cualquier escritura que invalide `all` lo refresca. */
  consolidado: {
    all: consolidado,
    avance: (params: ConsolidadoParams) => [...consolidado, "avance", params] as const,
    resultados: (params: ResultadosConsolidadoParams) => [...consolidado, "resultados", params] as const,
    exportacionOpciones: [...consolidado, "exportacion-opciones"] as const,
    exportacion: (params: ExportacionParams) => [...consolidado, "exportacion", params] as const,
  },
} as const
