import type {
  Cuestionario,
  CuestionarioConfig,
  CuestionarioPregunta,
  IntentoCuestionario,
  RevisionCuestionario,
} from "@/features/planeador/api/types/cuestionario"

export const ACTIVIDAD_SIN_CUESTIONARIO = 9101
export const ACTIVIDAD_BORRADOR = 9102
export const ACTIVIDAD_HABILITADO_SIN_INTENTOS = 9103
export const ACTIVIDAD_HABILITADO_CON_INTENTOS = 9104

const TIPO_ABIERTA = "Respuesta abierta"

const preguntas: CuestionarioPregunta[] = [
  {
    pk: 1,
    tipo: "Selección única",
    enunciado: "¿Cuál es la capital de Colombia?",
    puntajeMax: 2,
    opciones: [
      { pk: 11, texto: "Bogotá", esCorrecta: true },
      { pk: 12, texto: "Medellín", esCorrecta: false },
    ],
  },
  {
    pk: 2,
    tipo: "Selección múltiple",
    enunciado: "Seleccione los ríos de Colombia.",
    puntajeMax: 3,
    opciones: [
      { pk: 21, texto: "Magdalena", esCorrecta: true },
      { pk: 22, texto: "Cauca", esCorrecta: true },
      { pk: 23, texto: "Amazonas", esCorrecta: false },
    ],
  },
  { pk: 3, tipo: TIPO_ABIERTA, enunciado: "Explique la importancia de la Constitución de 1991.", puntajeMax: 5, opciones: [] },
]

function config(over: Partial<CuestionarioConfig>): CuestionarioConfig {
  return {
    pkCuestionario: 501,
    titulo: "Cuestionario del periodo",
    instrucciones: "Lea cada pregunta con atención.",
    apertura: "2026-03-10T08:00:00",
    cierre: "2026-03-12T18:00:00",
    duracionMin: 45,
    intentosPermitidos: 2,
    orden: "Fijo",
    retroalimentacion: "Resultado y comentarios",
    estado: "BORRADOR",
    habilitadoEn: null,
    tieneIntentos: false,
    intentosIniciados: 0,
    preguntas,
    adaptaciones: [
      {
        pkTactividadEstudiante: 7001,
        estudiante: "Ana María Pérez Gómez",
        tipos: ["Tiempo adicional"],
        tiempoAdicionalMin: 15,
        apertura: null,
        cierre: null,
        version: null,
      },
    ],
    ...over,
  }
}

const SIN_CUESTIONARIO: Cuestionario = {
  existe: false,
  config: null,
  puedeGuardar: true,
  puedeHabilitar: false,
  puedeRetirar: false,
}

const CUESTIONARIOS: Record<number, Cuestionario> = {
  [ACTIVIDAD_SIN_CUESTIONARIO]: SIN_CUESTIONARIO,
  [ACTIVIDAD_BORRADOR]: {
    existe: true,
    config: config({}),
    puedeGuardar: true,
    puedeHabilitar: true,
    puedeRetirar: false,
  },
  [ACTIVIDAD_HABILITADO_SIN_INTENTOS]: {
    existe: true,
    config: config({ estado: "HABILITADO", habilitadoEn: "2026-03-09T10:00:00" }),
    puedeGuardar: true,
    puedeHabilitar: false,
    puedeRetirar: true,
  },
  [ACTIVIDAD_HABILITADO_CON_INTENTOS]: {
    existe: true,
    config: config({ estado: "HABILITADO", habilitadoEn: "2026-03-09T10:00:00", tieneIntentos: true, intentosIniciados: 1 }),
    puedeGuardar: false,
    puedeHabilitar: false,
    puedeRetirar: false,
  },
}

export function cuestionarioMock(actividadId: number): Cuestionario {
  return CUESTIONARIOS[actividadId] ?? SIN_CUESTIONARIO
}

function fila(over: Partial<RevisionCuestionario> & Pick<RevisionCuestionario, "pkTactividadEstudiante" | "estudiante">): RevisionCuestionario {
  const base = {
    intentosUsados: 1,
    intentosPermitidos: 2,
    estadoRevision: "CALIFICADO",
    pkIntentoSeleccionado: over.pkTactividadEstudiante * 10,
    porcentaje: 80,
    estadoPublicacion: "SIN_PUBLICAR",
    esAlternativa: false,
    puedePublicar: true,
    puedeValorarAlternativa: true,
    porcentajeVigente: null,
    valoracion: null,
    evidencia: null,
    ...over,
  } satisfies Partial<RevisionCuestionario>
  const intentos =
    over.intentos ??
    Array.from({ length: base.intentosUsados }, (_, i) => ({
      pk: over.pkTactividadEstudiante * 10 + i,
      numero: i + 1,
      estado: "FINALIZADO" as const,
      estadoRevision: base.estadoRevision === "PENDIENTE_REVISION" ? ("PENDIENTE_REVISION" as const) : ("CALIFICADO" as const),
      porcentaje: base.porcentaje,
      inicio: "2026-03-10T08:05:00",
      finalizadoEn: "2026-03-10T08:40:00",
    }))
  const pendiente = intentos.find((i) => i.estadoRevision === "PENDIENTE_REVISION")
  return {
    ...base,
    pkIntentoSeleccionado: over.pkIntentoSeleccionado !== undefined ? over.pkIntentoSeleccionado : pendiente ? null : base.pkIntentoSeleccionado,
    intentos,
    numeroIntentoSeleccionado: base.pkIntentoSeleccionado != null && !pendiente ? (intentos[0]?.numero ?? null) : null,
    notaHomologada: base.porcentaje == null ? null : Math.round(base.porcentaje) / 10,
  }
}

const REVISION: RevisionCuestionario[] = [
  fila({
    pkTactividadEstudiante: 7001,
    estudiante: "Ana María Pérez Gómez",
    estadoRevision: "PENDIENTE_REVISION",
    porcentaje: null,
    puedePublicar: false,
  }),
  fila({ pkTactividadEstudiante: 7002, estudiante: "Carlos Andrés Ruiz Mora", intentosUsados: 2, porcentajeVigente: 65 }),
  fila({
    pkTactividadEstudiante: 7003,
    estudiante: "Daniela Torres Vega",
    porcentaje: 92,
    estadoPublicacion: "PUBLICADO",
    puedePublicar: false,
    puedeValorarAlternativa: false,
  }),
  fila({
    pkTactividadEstudiante: 7004,
    estudiante: "Esteban Díaz López",
    porcentaje: 55,
    estadoPublicacion: "PENDIENTE_APROBACION",
    puedePublicar: false,
    puedeValorarAlternativa: false,
  }),
  fila({
    pkTactividadEstudiante: 7005,
    estudiante: "Fabiana Castro Ríos",
    porcentaje: 30,
    estadoPublicacion: "RECHAZADO",
  }),
  fila({
    pkTactividadEstudiante: 7006,
    estudiante: "Gabriel Núñez Soto",
    intentosUsados: 0,
    estadoRevision: "SIN_INTENTOS",
    pkIntentoSeleccionado: null,
    porcentaje: null,
    puedePublicar: false,
  }),
  fila({
    pkTactividadEstudiante: 7007,
    estudiante: "Helena Vargas Ortiz",
    intentosUsados: 0,
    estadoRevision: "SIN_INTENTOS",
    pkIntentoSeleccionado: null,
    porcentaje: 70,
    esAlternativa: true,
    evidencia: { archivos: [{ pk: 9001, nombre: "acta-oral.pdf", orden: 1 }], enlace: null },
  }),
]

export function revisionMock(actividadId: number): RevisionCuestionario[] {
  return actividadId === ACTIVIDAD_HABILITADO_CON_INTENTOS ? REVISION : []
}

export function intentoMock(pkIntento: number): IntentoCuestionario {
  return {
    pkIntento,
    pkCuestionario: 501,
    numero: 1,
    pkTactividadEstudiante: Math.floor(pkIntento / 10),
    estudiante: "Ana María Pérez Gómez",
    estado: "FINALIZADO",
    estadoRevision: "PENDIENTE_REVISION",
    motivoFin: "ENTREGADO",
    inicio: "2026-03-10T08:05:00",
    finalizadoEn: "2026-03-10T08:40:00",
    puntos: 5,
    puntosPosibles: 10,
    porcentaje: 50,
    preguntas: preguntas.map((p, i) => ({
      pkPregunta: p.pk ?? i + 1,
      orden: i + 1,
      tipo: p.tipo,
      enunciado: p.enunciado,
      puntajeMax: p.puntajeMax,
      esManual: p.tipo === TIPO_ABIERTA,
      opciones: p.opciones.map((o, j) => ({ pkOpcion: o.pk ?? j + 1, orden: j + 1, texto: o.texto, esCorrecta: o.esCorrecta })),
      pkRespuesta: 800 + i,
      respuestaOpciones: p.opciones.length > 0 ? [p.opciones[0]!.pk ?? 1] : [],
      respuestaTexto: p.tipo === TIPO_ABIERTA ? "Consagró derechos fundamentales y la tutela." : null,
      puntos: p.tipo === TIPO_ABIERTA ? null : p.puntajeMax,
      comentario: null,
      archivos: [],
    })),
  }
}
