import { addDays, format } from "date-fns"

/** Encuestas del portal (Evaluación del Desempeño 2.1, etapa 2). La 1 está abierta y la 2 ya cerró. */
export interface EncuestaMock {
  pk_encuesta: number
  titulo: string
  cierra: string
  abierta: boolean
  afirmaciones: { id: number; texto: string }[]
}

const hoy = new Date()

export const ENCUESTAS_PORTAL: EncuestaMock[] = [
  {
    pk_encuesta: 1,
    titulo: "Encuesta a acudientes — Matemáticas · Juan Ramírez",
    cierra: format(addDays(hoy, 10), "yyyy-MM-dd"),
    abierta: true,
    afirmaciones: [
      { id: 1, texto: "El docente explica con claridad lo que el estudiante debe aprender." },
      { id: 2, texto: "El docente informa a tiempo los resultados de las evaluaciones." },
      { id: 3, texto: "El docente atiende las inquietudes de la familia con respeto." },
      { id: 4, texto: "El docente propone actividades que motivan al estudiante." },
      { id: 5, texto: "El docente trata a los estudiantes con respeto y sin distinción." },
    ],
  },
  {
    pk_encuesta: 2,
    titulo: "Encuesta a acudientes — Ciencias naturales · Marta López",
    cierra: format(addDays(hoy, -5), "yyyy-MM-dd"),
    abierta: false,
    afirmaciones: [{ id: 6, texto: "El docente explica con claridad lo que el estudiante debe aprender." }],
  },
]

/** Lista Respuesta de la encuesta (Anexo A). */
export const RESPUESTAS_ENCUESTA = [
  { pk_lista_valor: 9101, nombre: "Siempre", valor: "SIEMPRE" },
  { pk_lista_valor: 9102, nombre: "Casi siempre", valor: "CASI_SIEMPRE" },
  { pk_lista_valor: 9103, nombre: "A veces", valor: "A_VECES" },
  { pk_lista_valor: 9104, nombre: "Nunca", valor: "NUNCA" },
]

/** Solo se guarda que la matrícula respondió («encuesta:matrícula»), nunca qué respondió. */
export const encuestasRespondidas = new Set<string>()
