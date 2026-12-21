import type {
  CuestionarioEstudiante,
  IntentoEstudiante,
  PreguntaIntento,
} from "@/features/comunicaciones/cuestionario/api/types"

/** Cuestionario de la actividad del espacio de ejemplo (W.19.CUE.1–3): 2 intentos, el 1 ya publicado. */
export const ACTIVIDAD_CUESTIONARIO = 101

const enHoras = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString()

const preguntas = (): PreguntaIntento[] => [
  {
    pkPregunta: 1,
    tipo: "Selección única",
    enunciado: "¿Qué proceso convierte el agua líquida en vapor?",
    puntajeMax: 2,
    opciones: [
      { pkOpcion: 11, texto: "Condensación" },
      { pkOpcion: 12, texto: "Evaporación" },
      { pkOpcion: 13, texto: "Precipitación" },
    ],
    respuestaOpciones: null,
    respuestaTexto: null,
  },
  {
    pkPregunta: 2,
    tipo: "Selección múltiple",
    enunciado: "¿Cuáles son formas de precipitación?",
    puntajeMax: 2,
    opciones: [
      { pkOpcion: 21, texto: "Lluvia" },
      { pkOpcion: 22, texto: "Granizo" },
      { pkOpcion: 23, texto: "Niebla" },
    ],
    respuestaOpciones: null,
    respuestaTexto: null,
  },
  {
    pkPregunta: 3,
    tipo: "Respuesta abierta",
    enunciado: "Explique el ciclo del agua",
    puntajeMax: 6,
    opciones: [],
    respuestaOpciones: null,
    respuestaTexto: null,
  },
]

export const CORRECTAS: Record<number, number[]> = { 1: [12], 2: [21, 22] }

export const cuestionarioEstudianteMock: CuestionarioEstudiante = {
  pkCuestionario: 1,
  actividad: "Debate: el agua en la ciudad",
  grupo: "7°B",
  asignatura: "Ciencias naturales",
  titulo: "El ciclo del agua",
  instrucciones: "Responda con sus propias palabras. Puede volver a una pregunta antes de finalizar.",
  apertura: enHoras(-24),
  cierre: enHoras(72),
  duracionMin: 30,
  intentosPermitidos: 2,
  intentosUsados: 1,
  intentoEnCurso: null,
  ultimoIntento: null,
  estado: "DISPONIBLE",
  resultado: {
    numero: 1,
    finalizadoEn: enHoras(-20),
    publicado: true,
    porcentaje: 70,
    nota: 7.2,
    comentarios: "Repase la diferencia entre evaporación y condensación.",
  },
  solucionesDisponibles: false,
}

export const intentosEstudiante = new Map<number, IntentoEstudiante>()

export function nuevoIntento(): IntentoEstudiante {
  const pk = Math.max(100, ...intentosEstudiante.keys()) + 1
  const c = cuestionarioEstudianteMock
  const intento: IntentoEstudiante = {
    pkIntento: pk,
    numero: c.intentosUsados + 1,
    estado: "EN_CURSO",
    inicio: new Date().toISOString(),
    cierreEfectivo: new Date(Date.now() + (c.duracionMin ?? 60) * 60_000).toISOString(),
    segundosRestantes: (c.duracionMin ?? 60) * 60,
    titulo: c.titulo,
    instrucciones: c.instrucciones,
    preguntas: preguntas(),
    guardadoEn: null,
  }
  intentosEstudiante.set(pk, intento)
  return intento
}
