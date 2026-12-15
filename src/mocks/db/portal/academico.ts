import { addDays, format, startOfWeek } from "date-fns"

/*
 * Portal › Académico (W.1 a W.4): datos del prototipo en fechas relativas a hoy, para que Próximas, el calendario y
 * el período actual siempre tengan contenido. Dos matrículas, las de `portal-prematricula`: 7001 (Evaluativo) y
 * 7002 (Formativo, con datos de Transición). Recargar resetea los avisos.
 */
export const MATRICULAS_ACADEMICO = [7001, 7002] as const

const dia = (offset: number) => format(addDays(new Date(), offset), "yyyy-MM-dd")
const lunes = (offset = 0) => format(addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), offset), "yyyy-MM-dd")
const anio = new Date().getFullYear()

const PERIODOS = [
  { id: 701, nombre: "Período 1", desde: dia(-120), hasta: dia(-45), actual: false },
  { id: 702, nombre: "Período 2", desde: dia(-44), hasta: dia(30), actual: true },
  { id: 703, nombre: "Período 3", desde: dia(31), hasta: dia(110), actual: false },
]

export const contextoAcademico = (matricula: number) =>
  matricula === 7002
    ? {
        estudiante: "Luis Felipe Díaz Ruiz",
        establecimiento: "IE Central",
        grado: "Transición",
        grupo: "Transición A",
        grupo_id: 82,
        jornada: "Mañana",
        anio,
        formativo: true,
        nota_maxima: 10,
        decimales: 1,
        asignaturas_plan: 6,
        modo_asistencia: "DIARIA",
        periodos: PERIODOS,
      }
    : {
        estudiante: "Ana Sofía Pérez Gómez",
        establecimiento: "IE Central",
        grado: "Sexto",
        grupo: "6°A",
        grupo_id: 81,
        jornada: "Mañana",
        anio,
        formativo: false,
        nota_maxima: 10,
        decimales: 1,
        asignaturas_plan: 10,
        modo_asistencia: "CLASE",
        periodos: PERIODOS,
      }

interface ActividadMock {
  id: number
  titulo: string
  asignatura: string
  descripcion: string
  inicio: string
  cierre: string
  recursos: { tipo: "ARCHIVO" | "URL"; nombre: string; archivo_id: number | null; url: string | null }[]
  resultado?: {
    nota: number
    nota_original?: number
    valoracion: string
    momento?: string
    registrado: string
    enlace?: string
    evidencias?: { archivo_id: number; nombre: string }[]
  }
}

const pdf = (id: number, nombre: string) => ({ tipo: "ARCHIVO" as const, nombre, archivo_id: id, url: null })

export const ARCHIVOS_ACADEMICO = new Set([98001, 98002, 98003, 98004, 98005, 98006])

const EVALUATIVAS: ActividadMock[] = [
  {
    id: 8101, titulo: "Informe del experimento de germinación", asignatura: "Ciencias naturales",
    descripcion: "Registre las mediciones de las dos semanas y sus conclusiones.",
    inicio: lunes(-7), cierre: dia(0), recursos: [pdf(98001, "guia-germinacion.pdf")],
  },
  {
    id: 8102, titulo: "Mapa de las regiones naturales de Colombia", asignatura: "Ciencias sociales",
    descripcion: "Mapa a mano en un octavo de cartulina, con convenciones.",
    inicio: lunes(-7), cierre: dia(2), recursos: [pdf(98002, "plantilla-mapa.pdf")],
  },
  {
    id: 8103, titulo: "Prueba de resistencia", asignatura: "Educación física",
    descripcion: "Traer ropa deportiva e hidratación.", inicio: dia(1), cierre: dia(2), recursos: [],
  },
  {
    id: 8104, titulo: "Reseña de «El principito»", asignatura: "Lenguaje",
    descripcion: "Una página: personajes, idea central y opinión.",
    inicio: dia(5), cierre: dia(9),
    recursos: [pdf(98003, "rubrica-resena.pdf"), { tipo: "URL", nombre: "Guía de reseñas", archivo_id: null, url: "https://example.com/guia-resenas" }],
  },
  {
    id: 8105, titulo: "Taller de fracciones equivalentes", asignatura: "Matemáticas",
    descripcion: "Resuelva los ejercicios 1 a 12 del taller.", inicio: dia(-9), cierre: dia(-2), recursos: [],
    resultado: { nota: 8.4, valoracion: "Alto", registrado: dia(-2) },
  },
  {
    id: 8106, titulo: "Quiz: daily routines", asignatura: "Inglés",
    descripcion: "Vocabulario y oraciones sobre la rutina diaria.", inicio: dia(-1), cierre: dia(-1), recursos: [],
    resultado: { nota: 9.5, valoracion: "Superior", registrado: dia(-1) },
  },
  {
    id: 8107, titulo: "Exposición: el ciclo del agua", asignatura: "Ciencias naturales",
    descripcion: "Exposición de cinco minutos con material visual.", inicio: dia(-20), cierre: dia(-12), recursos: [],
    resultado: { nota: 6, nota_original: 4.5, valoracion: "Básico", registrado: dia(-10) },
  },
  {
    id: 8108, titulo: "Dictado de palabras con b y v", asignatura: "Lenguaje",
    descripcion: "", inicio: dia(-25), cierre: dia(-25), recursos: [],
    resultado: { nota: 7.8, valoracion: "Alto", registrado: dia(-24) },
  },
]

const FORMATIVAS: ActividadMock[] = [
  {
    id: 8201, titulo: "Cuento colectivo: «El viaje de la hormiga»", asignatura: "Dimensión comunicativa",
    descripcion: "Construimos un cuento entre todos, con dibujos y palabras.", inicio: lunes(), cierre: lunes(),
    recursos: [], resultado: { nota: 0, valoracion: "", momento: "Cierre", registrado: lunes() },
  },
  {
    id: 8202, titulo: "Mi cuerpo en movimiento: circuito de equilibrio", asignatura: "Dimensión corporal",
    descripcion: "Recorrido por estaciones para caminar sobre una línea, saltar en un pie y mantener el equilibrio con un saco de arena en la cabeza.",
    inicio: lunes(1), cierre: lunes(1), recursos: [],
    resultado: {
      nota: 0, valoracion: "", momento: "Cierre", registrado: lunes(1),
      evidencias: [{ archivo_id: 98004, nombre: "circuito-luis.jpg" }, { archivo_id: 98005, nombre: "registro-estaciones.pdf" }],
    },
  },
  {
    id: 8203, titulo: "Clasificar por color y tamaño", asignatura: "Dimensión cognitiva",
    descripcion: "Agrupar objetos por color y por tamaño.", inicio: lunes(2), cierre: lunes(2), recursos: [],
  },
  {
    id: 8204, titulo: "Pintura con hojas secas", asignatura: "Dimensión artística",
    descripcion: "Estampado con hojas secas y témpera.", inicio: lunes(3), cierre: dia(3),
    recursos: [pdf(98006, "materiales-pintura.pdf")],
  },
  {
    id: 8205, titulo: "Mi familia y yo", asignatura: "Dimensión socioafectiva",
    descripcion: "Dibujo y conversación sobre nuestra familia.", inicio: lunes(4), cierre: lunes(4), recursos: [],
    resultado: { nota: 0, valoracion: "", momento: "Proceso", registrado: lunes(4), enlace: "https://example.com/mi-familia" },
  },
]

export const actividadesDe = (matricula: number) => (matricula === 7002 ? FORMATIVAS : EVALUATIVAS)

export type EstadoAvisoMock = "POR_REVISAR" | "ACEPTADA" | "RECHAZADA"

export interface RegistroAsistenciaMock {
  fecha: string
  asignatura_id: number | null
  asignatura: string | null
  registro: "FALLA" | "RETRASO"
  justificada: boolean
  aviso_id: number | null
  aviso_estado: EstadoAvisoMock | null
  aviso_motivo: string | null
}

const reg = (
  offset: number,
  asignatura_id: number,
  asignatura: string,
  registro: "FALLA" | "RETRASO",
  extra: Partial<RegistroAsistenciaMock> = {},
): RegistroAsistenciaMock => ({
  fecha: dia(offset), asignatura_id, asignatura, registro, justificada: false, aviso_id: null, aviso_estado: null, aviso_motivo: null, ...extra,
})

export const asistenciaPorMatricula = new Map<number, RegistroAsistenciaMock[]>([
  [
    7001,
    [
      reg(-1, 3, "Inglés", "RETRASO"),
      reg(-4, 1, "Matemáticas", "FALLA", { justificada: true }),
      reg(-4, 2, "Lenguaje", "FALLA", { aviso_id: 3, aviso_estado: "POR_REVISAR" }),
      reg(-8, 4, "Ciencias naturales", "FALLA", {
        aviso_id: 2, aviso_estado: "RECHAZADA", aviso_motivo: "La excusa no corresponde a la fecha de la ausencia.",
      }),
      reg(-12, 1, "Matemáticas", "FALLA", { justificada: true, aviso_id: 1, aviso_estado: "ACEPTADA" }),
      reg(-18, 3, "Inglés", "FALLA"),
      reg(-21, 1, "Matemáticas", "RETRASO"),
      reg(-60, 2, "Lenguaje", "FALLA", { justificada: true }),
    ],
  ],
  [
    7002,
    [
      { ...reg(-3, 0, "", "FALLA"), asignatura_id: null, asignatura: null },
      { ...reg(-10, 0, "", "RETRASO"), asignatura_id: null, asignatura: null },
    ],
  ],
])

/** Plazo del acudiente para informar una falla (Regla 123), en días corridos. */
export const PLAZO_AUSENCIA_DIAS = 30

export const claveRegistro = (r: Pick<RegistroAsistenciaMock, "fecha" | "asignatura_id">) =>
  `${r.fecha}|${r.asignatura_id ?? ""}`

export function porInformar(matricula: number) {
  const hoy = dia(0)
  return (asistenciaPorMatricula.get(matricula) ?? [])
    .filter((r) => r.registro === "FALLA" && !r.justificada && r.aviso_id == null)
    .map((r) => ({
      fecha: r.fecha,
      asignatura_id: r.asignatura_id,
      asignatura: r.asignatura,
      fecha_limite: format(addDays(new Date(r.fecha), PLAZO_AUSENCIA_DIAS), "yyyy-MM-dd"),
    }))
    .filter((r) => r.fecha_limite >= hoy)
}

type Celda = [string, string]
const bloque = (orden: number, franja: string, dias: (Celda | null)[]) => ({
  orden, tipo: "BLOQUE", franja, leyenda: null,
  ...Object.fromEntries(
    ["lun", "mar", "mie", "jue", "vie", "sab"].flatMap((d, i) => [
      [`${d}_asignatura`, dias[i]?.[0] ?? null],
      [`${d}_docente`, dias[i]?.[1] ?? null],
    ]),
  ),
  jornada: "Mañana", responsable: "Carolina Medina",
})
const M: Celda = ["Matemáticas", "Javier Ramírez"]
const L: Celda = ["Lenguaje", "Carolina Medina"]
const CN: Celda = ["Ciencias naturales", "Diego Herrera"]
const CS: Celda = ["Ciencias sociales", "Paola Ríos"]
const I: Celda = ["Inglés", "Andrea Lozano"]
const EF: Celda = ["Educación física", "Mauricio Peña"]
const T: Celda = ["Tecnología", "Óscar Duarte"]
const A: Celda = ["Artística", "Lina Castro"]
const E: Celda = ["Ética", "Carolina Medina"]
const R: Celda = ["Religión", "Paola Ríos"]

export const HORARIO_ANA = [
  bloque(1, "7:00 – 7:55", [M, L, M, CN, I]),
  bloque(2, "7:55 – 8:50", [M, L, CS, CN, I]),
  bloque(3, "8:50 – 9:45", [CN, I, CS, L, EF]),
  { orden: 4, tipo: "RECESO", franja: "9:45 – 10:15", leyenda: "Descanso", jornada: "Mañana", responsable: "Carolina Medina" },
  bloque(5, "10:15 – 11:10", [CS, M, T, M, EF]),
  bloque(6, "11:10 – 12:05", [L, A, T, E, R]),
]

export const HORARIO_LUIS = [
  bloque(1, "7:00 – 8:00", [["Dimensión comunicativa", "Marcela Ortiz"], ["Dimensión corporal", "Marcela Ortiz"], ["Dimensión cognitiva", "Marcela Ortiz"], ["Dimensión artística", "Marcela Ortiz"], ["Dimensión socioafectiva", "Marcela Ortiz"]]),
  { orden: 2, tipo: "RECESO", franja: "8:00 – 8:30", leyenda: "Descanso", jornada: "Mañana", responsable: "Marcela Ortiz" },
  bloque(3, "8:30 – 9:30", [["Dimensión cognitiva", "Marcela Ortiz"], ["Dimensión comunicativa", "Marcela Ortiz"], ["Dimensión corporal", "Marcela Ortiz"], ["Dimensión socioafectiva", "Marcela Ortiz"], ["Dimensión artística", "Marcela Ortiz"]]),
]

/** Períodos con el informe disponible: el primero. */
export const INFORMES_DISPONIBLES = new Set([701])

export const PERFIL_ANA: Record<number, { tipo: string; promedio: number; actividades: number }[]> = {
  701: [
    { tipo: "Taller", promedio: 8.2, actividades: 3 },
    { tipo: "Quiz", promedio: 6.8, actividades: 4 },
    { tipo: "Examen", promedio: 7.1, actividades: 2 },
    { tipo: "Proyecto", promedio: 8.9, actividades: 1 },
  ],
  702: [
    { tipo: "Taller", promedio: 8.4, actividades: 1 },
    { tipo: "Quiz", promedio: 9.5, actividades: 1 },
  ],
}

export const PERIODOS_ACADEMICO = PERIODOS
