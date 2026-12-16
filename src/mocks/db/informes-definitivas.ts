import { PERIODOS_INFORME, estaConsolidado } from "@/mocks/db/informes"

/**
 * Datos de las pantallas A.5.DEF, A.5.PEN y A.5.CIE del prototipo (IE Central, 6°A/6°B/7°A).
 * Los ids de grupo reusan los del mock de Informes (502 hace de 6°A, 501 de 6°B; 503 no existe
 * en el listado y solo sale en el cierre por sede). Los textos de causa, estado y consecuencia
 * son los que devuelve el backend (V817), no inventos del front.
 */

export type EstadoPeriodoMock = "CON_DEFINITIVAS" | "SIN_DEFINITIVAS" | "NO_CALIFICADO"

/** Un período ya terminado sin definitivas guardadas es SIN_DEFINITIVAS; sin terminar, NO_CALIFICADO. */
export function estadoPeriodoDe(grupoId: number, periodoId: number): EstadoPeriodoMock {
  if (estaConsolidado(grupoId, periodoId)) return "CON_DEFINITIVAS"
  const periodo = PERIODOS_INFORME.find((p) => p.id === periodoId)
  return periodo?.termino ? "SIN_DEFINITIVAS" : "NO_CALIFICADO"
}

const GRUPO_NOMBRE: Record<number, string> = { 501: "6°B", 502: "6°A", 503: "7°A" }
export const nombreGrupoMock = (grupoId: number) => GRUPO_NOMBRE[grupoId] ?? String(grupoId)

const PERIODO_NOMBRE: Record<number, string> = { 201: "PE1", 202: "PE2", 203: "PE3", 204: "PE4" }
export const nombrePeriodoMock = (periodoId: number) => PERIODO_NOMBRE[periodoId] ?? String(periodoId)

export const SOLICITUD_PENDIENTE_6A = {
  pk: 9001,
  actividad_o_sesion: "Taller de fracciones",
  asignatura: "Aritmética",
  tipo: "Corrección de un resultado",
  por_decidir: 1,
  total: 1,
}

export const SIN_CALIFICAR_DEF2 = [
  {
    fk_tmatricula: 9102,
    estudiante: "Luis Pérez Rincón",
    fk_tasignatura: 4406,
    asignatura: "Inglés",
    causa_codigo: "SIN_SUMATIVAS",
    causa: "Sin actividades sumativas",
    consecuencia: "Del establecimiento: se puede nivelar",
  },
  {
    fk_tmatricula: 9102,
    estudiante: "Luis Pérez Rincón",
    fk_tasignatura: 4403,
    asignatura: "Ciencias Naturales",
    causa_codigo: "NIVELACION",
    causa: "Pendiente por nivelación",
    consecuencia: "Sigue pendiente por nivelación",
  },
  {
    fk_tmatricula: 9106,
    estudiante: "Tomás Díaz Arango",
    fk_tasignatura: 4407,
    asignatura: "Educación Artística",
    causa_codigo: "SOLO_JUSTIFICADAS",
    causa: "Solo ausencias justificadas",
    consecuencia: "Del estudiante: no lo perjudica",
  },
]

export const PENDIENTES_RESUMEN = [
  { fk_tperiodo_evaluacion: 201, periodo: "Período 1", responsables: 12, grupos: 5, estudiantes: 28 },
]

const ID_ASIGNATURA: Record<string, number> = { ARIT: 4401, CNAT: 4403, GEOM: 4405, INGL: 4406, DIBU: 4408 }

const filaResponsable = (
  r: {
    fk_tfuncionario: number | null
    responsable: string | null
    fk_tgrupo: number
    asignatura: string
    abrev: string
    codigo: string
    causa: string
    estudiantes: number
    coordinacion?: boolean
  },
  total: number,
) => ({
  fk_tfuncionario: r.fk_tfuncionario,
  responsable: r.responsable,
  fk_tgrupo: r.fk_tgrupo,
  grupo: nombreGrupoMock(r.fk_tgrupo),
  fk_tperiodo_evaluacion: 201,
  periodo: "Período 1",
  fk_tasignatura: ID_ASIGNATURA[r.abrev] ?? 4400,
  asignatura: r.asignatura,
  asignatura_abrev: r.abrev,
  causa_codigo: r.codigo,
  causa: r.causa,
  estudiantes: r.estudiantes,
  es_coordinacion: r.coordinacion ?? false,
  puede_registrar_externa: r.coordinacion ?? false,
  total,
})

const RESPONSABLES_BASE = [
  { fk_tfuncionario: 701, responsable: "Jorge Rincón", fk_tgrupo: 502, asignatura: "Aritmética", abrev: "ARIT", codigo: "SIN_REGISTRAR", causa: "Resultados sin registrar", estudiantes: 1 },
  { fk_tfuncionario: 701, responsable: "Jorge Rincón", fk_tgrupo: 502, asignatura: "Aritmética", abrev: "ARIT", codigo: "INCOMPLETAS", causa: "Calificaciones incompletas", estudiantes: 1 },
  { fk_tfuncionario: 702, responsable: "Marcela López", fk_tgrupo: 503, asignatura: "Inglés", abrev: "INGL", codigo: "SIN_SUMATIVAS", causa: "Sin actividades sumativas", estudiantes: 31 },
  { fk_tfuncionario: 703, responsable: "Rosa Gil Patiño", fk_tgrupo: 501, asignatura: "Geometría", abrev: "GEOM", codigo: "NIVELACION", causa: "Pendiente por nivelación", estudiantes: 1 },
  { fk_tfuncionario: null, responsable: null, fk_tgrupo: 502, asignatura: "Ciencias Naturales", abrev: "CNAT", codigo: "SIN_SUMATIVAS", causa: "Sin actividades sumativas", estudiantes: 1 },
  { fk_tfuncionario: null, responsable: "Coordinación", fk_tgrupo: 503, asignatura: "Dibujo", abrev: "DIBU", codigo: "EXTERNA", causa: "Nota externa sin registrar", estudiantes: 2, coordinacion: true },
]

/** Las 6 filas de PEN.2; `total` es el de la ficha («Mostrando 6 de 13»). */
export const PENDIENTES_RESPONSABLES = RESPONSABLES_BASE.map((r) => filaResponsable(r, 13))

const filaEstudiante = (
  e: {
    fk_tmatricula: number
    estudiante: string
    fk_tgrupo: number
    asignaturas: { asignatura: string; abrev: string; causa: string }[]
    responsables: string
    sinNotasNinguna?: boolean
  },
  total: number,
) => ({
  fk_tmatricula: e.fk_tmatricula,
  estudiante: e.estudiante,
  fk_tgrupo: e.fk_tgrupo,
  grupo: nombreGrupoMock(e.fk_tgrupo),
  fk_tperiodo_evaluacion: 201,
  periodo: "Período 1",
  asignaturas: e.asignaturas,
  cuantas: e.asignaturas.length,
  alerta: e.asignaturas.length > 1,
  sin_notas_ninguna: e.sinNotasNinguna ?? false,
  responsables: e.responsables,
  total,
})

const SIN_SUMATIVAS = "Sin actividades sumativas"

/** Las 5 filas de PEN.3; `total` es el de la ficha («Mostrando 5 de 28»). */
export const PENDIENTES_ESTUDIANTES = [
  filaEstudiante(
    {
      fk_tmatricula: 9201,
      estudiante: "Nicolás Herrera Silva",
      fk_tgrupo: 501,
      asignaturas: ["ARIT", "GEOM", "LENG", "INGL", "CNAT"].map((abrev) => ({ asignatura: abrev, abrev, causa: SIN_SUMATIVAS })),
      responsables: "Marcela López, Rosa Gil Patiño y 2 más",
      sinNotasNinguna: true,
    },
    28,
  ),
  filaEstudiante(
    {
      fk_tmatricula: 9102,
      estudiante: "Luis Pérez Rincón",
      fk_tgrupo: 502,
      asignaturas: [
        { asignatura: "Aritmética", abrev: "ARIT", causa: "Resultados sin registrar" },
        { asignatura: "Inglés", abrev: "INGL", causa: SIN_SUMATIVAS },
      ],
      responsables: "Jorge Rincón, Marcela López",
    },
    28,
  ),
  filaEstudiante(
    {
      fk_tmatricula: 9106,
      estudiante: "Tomás Díaz Arango",
      fk_tgrupo: 502,
      asignaturas: [
        { asignatura: "Aritmética", abrev: "ARIT", causa: "Calificaciones incompletas" },
        { asignatura: "Geometría", abrev: "GEOM", causa: "Pendiente por nivelación" },
      ],
      responsables: "Jorge Rincón, Rosa Gil Patiño",
    },
    28,
  ),
  filaEstudiante(
    {
      fk_tmatricula: 9301,
      estudiante: "Valentina Rojas Peña",
      fk_tgrupo: 503,
      asignaturas: [
        { asignatura: "Dibujo", abrev: "DIBU", causa: "Nota externa sin registrar" },
        { asignatura: "Electricidad", abrev: "ELEC", causa: "Nota externa sin registrar" },
      ],
      responsables: "Coordinación",
    },
    28,
  ),
  filaEstudiante(
    {
      fk_tmatricula: 9202,
      estudiante: "Isabella Vargas Ruiz",
      fk_tgrupo: 501,
      asignaturas: [{ asignatura: "Geometría", abrev: "GEOM", causa: "Pendiente por nivelación" }],
      responsables: "Rosa Gil Patiño",
    },
    28,
  ),
]

export const CIERRE_DEFINITIVAS_PENDIENTES = [
  { fk_tperiodo_academico: 301, fk_tgrupo: 501, grado: "6°", grupo: "B", grupo_etiqueta: "6°B", fk_tperiodo_evaluacion: 204, periodo: "PE4", estudiantes: 30, no_calificable_desde: "2027-11-25" },
  { fk_tperiodo_academico: 301, fk_tgrupo: 503, grado: "7°", grupo: "A", grupo_etiqueta: "7°A", fk_tperiodo_evaluacion: 204, periodo: "PE4", estudiantes: 34, no_calificable_desde: "2027-11-25" },
]

export const CIERRE_HABILITACIONES_PENDIENTES = [
  { fk_tperiodo_academico: 301, periodo_academico: "2027", fk_tgrupo: 502, grado: "6°", grupo: "A", grupo_etiqueta: "6°A", fk_tperiodo_evaluacion: 203, periodo_evaluacion: "PE3", fk_tasignatura: 4401, asignatura: "Aritmética", responsable: "Marcela López", fk_tactividad: 7001, fk_tmatricula: 9106, estudiante: "Tomás Díaz Arango", estado: "PENDIENTE", estado_texto: "Pendiente de aprobación" },
  { fk_tperiodo_academico: 301, periodo_academico: "2027", fk_tgrupo: 502, grado: "6°", grupo: "A", grupo_etiqueta: "6°A", fk_tperiodo_evaluacion: 203, periodo_evaluacion: "PE3", fk_tasignatura: 4401, asignatura: "Aritmética", responsable: "Marcela López", fk_tactividad: 7001, fk_tmatricula: 9102, estudiante: "Juan Esteban Mora", estado: "SIN_ENVIAR", estado_texto: "Sin enviar" },
  { fk_tperiodo_academico: 301, periodo_academico: "2027", fk_tgrupo: 501, grado: "6°", grupo: "B", grupo_etiqueta: "6°B", fk_tperiodo_evaluacion: 204, periodo_evaluacion: "PE4", fk_tasignatura: 4405, asignatura: "Geometría", responsable: "Jorge Rincón", fk_tactividad: 7002, fk_tmatricula: 9203, estudiante: "Samuel Ortiz Vega", estado: "SIN_NOTA", estado_texto: "Pendiente de calificar" },
]

const SIN_NOTA_FINAL_INICIAL = [
  { fk_tmatricula: 9102, estudiante: "Luis Pérez Rincón", fk_tgrupo: 502, grado: "6°", grupo: "A", grupo_etiqueta: "6°A", periodos: [{ fk_tperiodo_evaluacion: 201, nombre: "PE1" }, { fk_tperiodo_evaluacion: 204, nombre: "PE4" }], fk_tasignatura: 4406, asignatura: "Inglés", fk_tfuncionario: null, responsable: null, periodos_sin_nota: "PE1 a PE4", causa_codigo: "SIN_SUMATIVAS", causa: "Sin actividades sumativas", puede_cerrar: true },
]

const cerradasSinCalificar = new Set<string>()

export function cerrarSinCalificarMock(matriculaId: number, asignaturaId: number): "ok" | "yaCerrada" {
  const clave = `${matriculaId}-${asignaturaId}`
  if (cerradasSinCalificar.has(clave)) return "yaCerrada"
  cerradasSinCalificar.add(clave)
  return "ok"
}

/** CIE.3 sin lo ya cerrado como Sin calificar, con `total` en cada fila como el backend. */
export function sinNotaFinalVigentes() {
  const filas = SIN_NOTA_FINAL_INICIAL.filter((f) => !cerradasSinCalificar.has(`${f.fk_tmatricula}-${f.fk_tasignatura}`))
  return filas.map((f) => ({ ...f, total: filas.length }))
}

export const ORIGEN_HOMOLOGADA = {
  grupo_origen: "6°B",
  responsable_ensenanza: "Jorge Rincón Díaz",
  snapshot: "Cambio de grupo · 18/03/2027",
  motivo: "Cambio de grupo",
  fecha_cambio: "2027-03-18",
  grupo_anterior: "6°B",
  corregida: false,
  enfoque: "EVALUATIVO",
  registros_narrativos: [],
  nota: 8.0,
  valoracion: "Alto",
  porcentaje_cursado: 100,
  actividades: [
    { nombre: "Lectura crítica de cuentos", fecha: "2027-02-12", nota: 7.8 },
    { nombre: "Ensayo argumentativo", fecha: "2027-03-05", nota: 8.2 },
    { nombre: "Exposición oral", fecha: "2027-03-14", nota: 7.9 },
  ],
}
