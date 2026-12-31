import { addDays, format } from "date-fns"

// Portal › Seguimiento (W.8 a W.14), docs/portal/contrato-seguimiento.md. 7001 y 7002 son las de `portal-prematricula`;
// 7003 (9°A) tiene el proceso disciplinario; 7004 y 7005 (11°A), el servicio social; 7006 es la matrícula propia del estudiante con cuenta. Escenarios: `portal-mock-<pantalla>`.
export const MATRICULAS_SEGUIMIENTO = [7001, 7002, 7003, 7004, 7005, 7006] as const

export const ESTUDIANTES_SEGUIMIENTO = [
  { fk_tmatricula: 7003, estudiante_nombre: "Andrés Moreno Ríos", grado_grupo: "9°A", establecimiento_nombre: "IE Central", anio: 2026, es_propia: false },
  { fk_tmatricula: 7004, estudiante_nombre: "Camila Vargas Peña", grado_grupo: "11°A", establecimiento_nombre: "IE Central", anio: 2026, es_propia: false },
  { fk_tmatricula: 7005, estudiante_nombre: "Juliana Mejía Ortiz", grado_grupo: "11°A", establecimiento_nombre: "IE Central", anio: 2026, es_propia: false },
]

/** Lo que `GET /portal/mis-estudiantes` devuelve al estudiante con cuenta: su propia matrícula, de Media. */
export const ESTUDIANTE_PROPIO = { fk_tmatricula: 7006, estudiante_nombre: "Valentina Rojas Cruz", grado_grupo: "11°A", establecimiento_nombre: "IE Central", anio: 2026, es_propia: true }

export const ESCENARIOS = {
  anotaciones: ["completo", "vacio"],
  observaciones: ["completo", "vacio"],
  citaciones: ["programada", "sin-programadas", "vacio"],
  compromisos: ["pendiente", "vigente", "vacio"],
  procesos: ["decidido", "cargos", "confirmado", "recurso", "vacio"],
  plan: ["propuesto", "activo", "sin-plan"],
  piar: ["acordado", "sin-version"],
  actividades: ["por-matricula", "no-aplica", "sin-actividades"],
  familia: ["por-confirmar", "confirmada", "sin-diligenciar", "no-modificable", "error-validacion"],
} as const
type Pantalla = keyof typeof ESCENARIOS

const dia = (offset: number) => format(addDays(new Date(), offset), "yyyy-MM-dd")
const hora = (offset: number, h: string) => `${dia(offset)}T${h}:00`
const anio = new Date().getFullYear()

function guardado(clave: string) {
  try {
    return globalThis.localStorage?.getItem(clave) ?? null
  } catch {
    return null
  }
}

export function escenario<P extends Pantalla>(pantalla: P, porDefecto: (typeof ESCENARIOS)[P][number]) {
  const fijado = guardado(`portal-mock-${pantalla}`)
  return (ESCENARIOS[pantalla] as readonly string[]).find((e) => e === fijado) ?? porDefecto
}

export const matriculaValida = (matricula: number) => MATRICULAS_SEGUIMIENTO.some((m) => m === matricula)

// Lo que cambian las escrituras dentro de la sesión.
export const citacionesConfirmadas = new Set<number>()
export const compromisosAceptados = new Set<number>()
export const planesAceptados = new Set<number>()
export const notificacionesConfirmadas = new Map<number, string>()

export function anotacionesDe(matricula: number) {
  if (escenario("anotaciones", "completo") === "vacio" || matricula !== 7001) return []
  return [
    { id: 1, tipo: "ANOTACION", fecha: dia(-3), codigo: "P03", titulo: "Solidaridad con sus compañeros", detalle: "Ayudó a un compañero a ponerse al día con los talleres.", valoracion: "POSITIVO", situacion: null, registrado_por: "J. Ramírez" },
    { id: 2, tipo: "ANOTACION", fecha: dia(-14), codigo: "N07", titulo: "Agresión verbal", detalle: null, valoracion: "NEGATIVO", situacion: "TIPO_II", registrado_por: null },
    { id: 3, tipo: "RECONOCIMIENTO", fecha: dia(-32), codigo: null, titulo: "Izada de bandera", detalle: "Día del idioma", valoracion: null, situacion: null, registrado_por: "C. Medina" },
    { id: 4, tipo: "RECONOCIMIENTO", fecha: dia(-38), codigo: null, titulo: "Mejor desempeño académico", detalle: "Puesto 1 en 6°A", valoracion: null, situacion: null, registrado_por: "Coordinación académica" },
    { id: 5, tipo: "ANOTACION", fecha: dia(-56), codigo: "P05", titulo: "Participación destacada en clase", detalle: "Lideró la exposición de Ciencias naturales.", valoracion: "POSITIVO", situacion: null, registrado_por: "M. Gómez" },
  ]
}

export function observacionesDe(matricula: number) {
  if (escenario("observaciones", "completo") === "vacio" || matricula !== 7001) return []
  const fila = (pk: number, periodo: number, orden: number, offset: number, titulo: string, observacion: string) => ({
    fk_tperiodo_evaluacion: periodo,
    periodo_nombre: `Período ${orden}`,
    periodo_orden: orden,
    anio,
    pk,
    fecha: dia(offset),
    titulo,
    observacion,
  })
  return [
    fila(1, 702, 2, -4, "Actividades de refuerzo para vacaciones", "Leer un libro de su elección y escribir una reseña de una página; repasar las tablas de multiplicar con los juegos de la guía entregada."),
    fila(2, 702, 2, -12, "Avance en convivencia", "Ana ha mejorado su relación con sus compañeros y participa con respeto en las actividades del grupo."),
    fila(3, 701, 1, -60, "Recomendaciones para el grupo", "El grupo 6°A mostró buen compromiso en el período. Recomendamos mantener la lectura diaria en casa."),
  ]
}

export function citacionesDe(matricula: number) {
  const e = escenario("citaciones", "programada")
  if (e === "vacio" || matricula !== 7001) return []
  const base = [
    { id: 11, fecha_hora: hora(-60, "10:00"), lugar: "Sala de profesores, sede IE Central", motivo: "Situación académica", estado: "ASISTIO" },
    { id: 12, fecha_hora: hora(-20, "14:30"), lugar: "Coordinación, sede IE Central", motivo: "Seguimiento del compromiso académico.", estado: "NO_ASISTIO" },
  ]
  const programada = {
    id: 10,
    fecha_hora: hora(5, "07:00"),
    lugar: "Coordinación, sede IE Central",
    motivo: "Hubo una situación de convivencia que involucra a su estudiante y requiere su presencia.",
    estado: citacionesConfirmadas.has(10) ? "CONFIRMADA" : "PROGRAMADA",
  }
  return (e === "programada" ? [programada, ...base] : base).map((c) => ({
    ...c,
    puede_confirmar: c.estado === "PROGRAMADA",
  }))
}

export function compromisosDe(matricula: number) {
  const e = escenario("compromisos", "pendiente")
  if (e === "vacio" || matricula !== 7001) return []
  const vigente = e === "vigente" || compromisosAceptados.has(20)
  return [
    {
      id: 20,
      tipo: "ACADEMICO",
      estado: vigente ? "VIGENTE" : "PENDIENTE_ACEPTACION",
      fecha: dia(-2),
      fecha_revision: dia(30),
      puede_aceptar: !vigente,
      items: [
        { orden: 1, descripcion: "Entregar a tiempo los talleres de Lengua", responsable: "Estudiante", plazo: dia(10) },
        { orden: 2, descripcion: "Revisar la agenda escolar cada semana", responsable: "Acudiente", plazo: dia(30) },
      ],
    },
    {
      id: 21,
      tipo: "CONVIVENCIA",
      estado: "CUMPLIDO",
      fecha: dia(-90),
      fecha_revision: dia(-45),
      puede_aceptar: false,
      items: [{ orden: 1, descripcion: "Resolver los conflictos hablando con respeto", responsable: "Estudiante", plazo: dia(-50) }],
    },
  ]
}

const archivo = (id: number, nombre: string, tamano: number) => ({ archivo_id: id, archivo_nombre: nombre, archivo_tamano: tamano })

export const ARCHIVOS_SEGUIMIENTO = new Set([98101, 98102, 98103])

const confirmado = (notificacion: number) => notificacionesConfirmadas.get(notificacion) ?? null

/** El botón Confirmar recibido solo mientras nadie haya registrado el recibo. */
const conRecibo = <T extends { confirmado_en: string | null }>(notificacion: T) => ({
  ...notificacion,
  puede_confirmar: notificacion.confirmado_en == null,
})

export function procesosDe(matricula: number) {
  const e = escenario("procesos", "decidido")
  if (e === "vacio" || matricula !== 7003) return []
  const cargos = {
    comunicado_el: dia(-40),
    notificacion_id: 501,
    confirmado_en: e === "confirmado" || e === "recurso" ? dia(-39) : confirmado(501),
    plazo_descargos: dia(-35),
    items: [
      {
        orden: 1,
        codigo: "N07",
        nombre: "Agresión verbal",
        gravedad: "Grave",
        norma: "Manual de Convivencia, art. 38, num. 4",
        descripcion: "En el descanso insultó y empujó a un compañero de 8°B.",
        pruebas: [{ descripcion: "Testimonio de la docente de turno", ...archivo(98101, "testimonio.pdf", 48213) }],
      },
    ],
  }
  const decision = {
    notificada_el: dia(-26),
    notificacion_id: 502,
    confirmado_en: e === "confirmado" || e === "recurso" ? dia(-25) : confirmado(502),
    instancia: "Coordinador",
    fecha: dia(-26),
    cargos_probados: [1],
    motivacion: "Está probado, con el testimonio de la docente de turno y lo que Andrés reconoció en los descargos, que agredió verbalmente a un compañero.",
    acto: archivo(98102, "resolucion-proceso.pdf", 90412),
    sanciones: [
      { nombre: "Amonestación escrita", fecha_inicio: dia(-26), fecha_fin: dia(-26), detalle: "Queda registrada en el observador." },
      { nombre: "Actividad pedagógica reparadora", fecha_inicio: dia(-20), fecha_fin: dia(-17), detalle: "Taller sobre resolución pacífica de conflictos." },
    ],
    plazo_recursos_dias: 5,
  }
  const recurso = {
    tipo: "Reposición",
    fecha_presentacion: dia(-22),
    resuelto_el: dia(-15),
    resultado: "Confirma la decisión",
    instancia: "Coordinador",
    motivacion: "Los argumentos del recurso no desvirtúan las pruebas del proceso.",
    acto: archivo(98103, "resolucion-recurso.pdf", 70221),
    notificacion_id: 503,
    confirmado_en: confirmado(503),
  }
  return [
    {
      id: 301,
      numero: `${anio}-005`,
      fecha_apertura: dia(-42),
      estado: e === "cargos" ? "EN_DESCARGOS" : e === "recurso" ? "EN_RECURSO" : "DECIDIDO",
      cargos: conRecibo(cargos),
      decision: e === "cargos" ? null : { ...conRecibo(decision), limite_recursos: decision.confirmado_en ? dia(-18) : null },
      recursos: e === "recurso" ? [conRecibo(recurso)] : [],
    },
  ]
}

const planPreventivo = (matricula: number) => {
  const e = escenario("plan", "propuesto")
  if (e === "sin-plan" || matricula !== 7001) return null
  const activo = e === "activo" || planesAceptados.has(40)
  return {
    id: 40,
    objetivo: "Mejorar la asistencia a clase",
    estado: activo ? "ACTIVO" : "PROPUESTO",
    fecha_inicio: dia(-3),
    fecha_fin_prevista: dia(60),
    fecha_aceptacion: activo ? dia(0) : null,
    canal_aceptacion: activo ? "PORTAL" : null,
    puede_aceptar: !activo,
    acciones: [
      { id: 1, tipo_nombre: "Tutoría", descripcion: "Tutoría de Matemáticas", plazo: dia(15), estado: "PENDIENTE" },
      { id: 2, tipo_nombre: "Reunión", descripcion: "Reunión con el acudiente", plazo: dia(8), estado: "PENDIENTE" },
    ],
  }
}

/** Forma de `GET /portal/prevencion/plan` (V650): una fila con `datos`. */
export const planDe = (matricula: number, nombre: string) => ({
  datos: { fk_tmatricula: matricula, estudiante_nombre: nombre, grado_grupo: "6°A", plan: planPreventivo(matricula) },
})

export function piarDe(matricula: number) {
  if (escenario("piar", "acordado") === "sin-version" || matricula !== 7001) return { version: null, actividades: [] }
  return {
    version: {
      numero: "1.1",
      fecha_acuerdo: dia(-60),
      estado: "ACORDADA",
      compromisos_familia: "Acompañar la lectura diaria en casa.",
    },
    actividades: [
      { id: 1, actividad: "Lectura con lupa", frecuencia: "Diaria", responsable: "Marcela Gómez", fecha_revision: dia(25), resultado: "Se cumplió la mayoría de los días." },
      { id: 2, actividad: "Pausas activas entre clases", frecuencia: "Cada clase", responsable: "Docente de aula", fecha_revision: dia(25), resultado: "" },
    ],
  }
}

const ACTIVIDAD_SABADOS = { id: 1, nombre: "Alfabetización en la biblioteca", horario: "Sábados, 8:00 a 11:00 a. m.", estado: "INSCRITO" }

export function actividadesDe(matricula: number) {
  const e = escenario("actividades", "por-matricula")
  if (e === "no-aplica") return { aplica: false, estudiante: "", actividades: [], servicio_social: null, aviso: null }
  if (matricula === 7004) {
    return {
      aplica: true,
      estudiante: "Camila Vargas Peña",
      actividades: e === "sin-actividades" ? [] : [ACTIVIDAD_SABADOS],
      servicio_social: { horas: 80, horas_requeridas: 80, estado: "CUMPLIDO", grados_texto: "Décimo y Undécimo" },
      aviso: null,
    }
  }
  if (matricula === 7006) {
    return {
      aplica: true,
      estudiante: ESTUDIANTE_PROPIO.estudiante_nombre,
      actividades: e === "sin-actividades" ? [] : [ACTIVIDAD_SABADOS],
      servicio_social: { horas: 40, horas_requeridas: 80, estado: "EN_CURSO", grados_texto: "Décimo y Undécimo" },
      aviso: null,
    }
  }
  if (matricula === 7005) {
    return {
      aplica: true,
      estudiante: "Juliana Mejía Ortiz",
      actividades: e === "sin-actividades" ? [] : [
        { id: 2, nombre: "Apoyo en el Hospital San Rafael", horario: "Sábados, 8:00 a. m. a 12:00 m.", estado: "INSCRITO" },
        ACTIVIDAD_SABADOS,
      ],
      servicio_social: { horas: 60, horas_requeridas: 80, estado: "EN_CURSO", grados_texto: "Décimo y Undécimo" },
      aviso: { horas_faltan: 20, fin_anio: `${anio}-11-30` },
    }
  }
  return {
    aplica: true,
    estudiante: matricula === 7002 ? "Luis Felipe Díaz Ruiz" : "Ana Sofía Pérez Gómez",
    actividades: e === "sin-actividades" ? [] : [{ id: 3, nombre: "Escuela de fútbol", horario: "Miércoles, 3:00 a 5:00 p. m.", estado: "INSCRITO" }],
    servicio_social: null,
    aviso: null,
  }
}

export function estrategiasDe(matricula: number) {
  if (matricula === 7004) {
    return [{ id: 1, nombre: "Alimentación escolar", tipo_nombre: "Apoyo", estado: "EN_EJECUCION", fecha_ingreso: `${anio}-02-01`, fecha_salida: null }]
  }
  return []
}
