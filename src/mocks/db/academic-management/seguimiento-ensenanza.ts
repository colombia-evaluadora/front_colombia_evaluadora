import type {
  AgendaActividadDto,
  AgendaClaseDto,
  AgendaResumenDto,
  OpcionDto,
  SeguimientoParametrosDto,
  SeguimientoRowDto,
} from "@/features/academic-management/seguimiento-ensenanza/api/types"

const SEDE = 1
const MANANA = 501
const TARDE = 502

interface Plan {
  docente: number
  nombre: string
  jornada: number
  grupos: string
  areas: Array<{ grupo: number; gradoGrupo: string; asignatura: number; area: string }>
  cifras: [programadas: number, enCurso: number, porCalificar: number, retrasadas: number, pct: number, asistencias: number]
  /** Rótulo oficial del Referente de su carga; `null` = la carga abarca varios rótulos. */
  rotulo: readonly [singular: string, plural: string] | null
}

const ACTIVIDAD = ["Actividad", "Actividades"] as const

const PLANES: Plan[] = [
  {
    docente: 11,
    nombre: "Jorge Rincón Díaz",
    jornada: MANANA,
    grupos: "10°A, 11°A",
    areas: [
      { grupo: 101, gradoGrupo: "10°A", asignatura: 1, area: "Lengua castellana" },
      { grupo: 102, gradoGrupo: "11°A", asignatura: 1, area: "Lengua castellana" },
    ],
    cifras: [3, 1, 2, 4, 62, 5],
    rotulo: ACTIVIDAD,
  },
  {
    docente: 12,
    nombre: "Marcela López Herrera",
    jornada: MANANA,
    grupos: "6°A, 6°B, 7°A",
    areas: [
      { grupo: 103, gradoGrupo: "6°A", asignatura: 2, area: "Aritmética" },
      { grupo: 104, gradoGrupo: "6°B", asignatura: 3, area: "Geometría" },
      { grupo: 105, gradoGrupo: "7°A", asignatura: 4, area: "Estadística" },
    ],
    cifras: [4, 2, 1, 2, 81, 3],
    rotulo: ACTIVIDAD,
  },
  {
    docente: 13,
    nombre: "Rosa Gil Patiño",
    jornada: MANANA,
    grupos: "10°A, 11°A",
    areas: [
      { grupo: 101, gradoGrupo: "10°A", asignatura: 5, area: "Física" },
      { grupo: 102, gradoGrupo: "11°A", asignatura: 6, area: "Química" },
    ],
    cifras: [2, 1, 0, 1, 88, 0],
    rotulo: ACTIVIDAD,
  },
  {
    docente: 14,
    nombre: "Samuel Ortiz León",
    jornada: TARDE,
    grupos: "9°A, 10°A",
    areas: [
      { grupo: 106, gradoGrupo: "9°A", asignatura: 7, area: "Filosofía" },
      { grupo: 107, gradoGrupo: "10°A", asignatura: 8, area: "Ciencias políticas y económicas" },
    ],
    cifras: [1, 1, 1, 0, 93, 2],
    rotulo: null,
  },
  {
    docente: 15,
    nombre: "Diana Prada Suárez",
    jornada: MANANA,
    grupos: "6°A a 11°A",
    areas: [
      { grupo: 103, gradoGrupo: "6°A", asignatura: 9, area: "Inglés" },
      { grupo: 102, gradoGrupo: "11°A", asignatura: 9, area: "Inglés" },
    ],
    cifras: [5, 1, 0, 0, 97, 1],
    rotulo: ["Experiencia", "Experiencias"],
  },
  {
    docente: 16,
    nombre: "Andrés Mora Vega",
    jornada: TARDE,
    grupos: "6°A a 11°A",
    areas: [
      { grupo: 106, gradoGrupo: "9°A", asignatura: 10, area: "Educación física, recreación y deportes" },
      { grupo: 107, gradoGrupo: "10°A", asignatura: 10, area: "Educación física, recreación y deportes" },
    ],
    cifras: [2, 0, 0, 0, 100, 0],
    rotulo: ACTIVIDAD,
  },
]

const NOMBRE_JORNADA: Record<number, string> = { [MANANA]: "Mañana", [TARDE]: "Tarde" }

const PERIODOS = [
  { pk: 701, nombre: "Período 1", inicio: "2026-01-19", fin: "2026-06-12" },
  { pk: 702, nombre: "Período 2", inicio: "2026-06-15", fin: "2026-12-18" },
]

/** Grupos en modo de asistencia Diaria: sus clases llegan sin estado de sesión. */
const GRUPOS_DIARIA = new Set([106, 107])
/** Festivo del mock: en cualquier rango que lo contenga el día sale inhábil con su motivo. */
const FESTIVO_MMDD = "12-08"

export const seguimientoDb: SeguimientoRowDto[] = PLANES.map((p) => {
  const [programadas, enCurso, porCalificar, retrasadas, pct, asistencias] = p.cifras
  return {
    fk_tfuncionario: p.docente,
    docente_nombre: p.nombre,
    fk_tsede: SEDE,
    sede_nombre: "IE Central",
    fk_tlv_jornada: p.jornada,
    jornada_nombre: NOMBRE_JORNADA[p.jornada] ?? null,
    grupos_texto: p.grupos,
    carga: p.areas.map((a) => ({
      fk_tgrupo: a.grupo,
      grado_grupo: a.gradoGrupo,
      fk_tgrado: Math.floor(a.grupo / 100),
      fk_tasignatura: a.asignatura,
      asignatura: a.area,
      area: a.area,
    })),
    programadas,
    en_curso: enCurso,
    por_calificar: porCalificar,
    retrasadas,
    resultados_esperados: 100,
    resultados_registrados: pct,
    resultados_pct: pct,
    asistencias_pendientes: asistencias,
    total_count: PLANES.length,
    rotulo_ejecucion: p.rotulo?.[0] ?? null,
    rotulo_ejecucion_plural: p.rotulo?.[1] ?? null,
  }
})

const grupos = new Map<number, OpcionDto>()
const asignaturas = new Map<number, OpcionDto>()
for (const p of PLANES) {
  for (const a of p.areas) {
    grupos.set(a.grupo, {
      tipo: "GRUPO",
      pk: a.grupo,
      nombre: a.gradoGrupo,
      fk_tsede: SEDE,
      sede_nombre: "IE Central",
      fk_tlv_jornada: p.jornada,
    })
    asignaturas.set(a.asignatura, {
      tipo: "ASIGNATURA",
      pk: a.asignatura,
      nombre: a.area,
      fk_tsede: null,
      sede_nombre: null,
      fk_tlv_jornada: null,
    })
  }
}

export const seguimientoOpciones: OpcionDto[] = [
  { tipo: "SEDE", pk: SEDE, nombre: "IE Central", fk_tsede: SEDE, sede_nombre: "IE Central", fk_tlv_jornada: null },
  { tipo: "JORNADA", pk: MANANA, nombre: "Mañana", fk_tsede: null, sede_nombre: null, fk_tlv_jornada: MANANA },
  { tipo: "JORNADA", pk: TARDE, nombre: "Tarde", fk_tsede: null, sede_nombre: null, fk_tlv_jornada: TARDE },
  ...[...grupos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
  ...[...asignaturas.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
  ...PERIODOS.map((p) => ({
    tipo: "PERIODO" as const,
    pk: p.pk,
    nombre: p.nombre,
    fk_tsede: SEDE,
    sede_nombre: "IE Central",
    fk_tlv_jornada: null,
    fecha_inicio: `${p.inicio}T00:00:00.000Z`,
    fecha_fin: `${p.fin}T00:00:00.000Z`,
  })),
]

const ESTADOS_ACTIVIDAD = ["VENCIDA", "PENDIENTE_POR_EVALUAR", "EN_EVALUACION", "PROGRAMADA", "FINALIZADA"]
const DIA_MS = 86_400_000
const diaIso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** Como el backend: el grupo es la letra y el rótulo del grupo va armado sin «°» («10A»). */
const grupoDeCarga = (gradoGrupo: string) => ({
  grupo: gradoGrupo.slice(-1),
  grado_grupo: gradoGrupo.replace("°", ""),
})

export interface AgendaMock {
  actividades: AgendaActividadDto[]
  clases: AgendaClaseDto[]
  resumen: AgendaResumenDto
}

/** Agenda ficticia y estable de un Responsable: una clase por día hábil y bloque de su carga, y una actividad por estado. */
export function agendaMock(funcionario: number, desde: string, hasta: string, periodo?: number): AgendaMock {
  const fila = seguimientoDb.find((f) => f.fk_tfuncionario === funcionario)
  // Con rótulo NULL en el tablero la agenda mezcla rótulos: cada actividad trae el suyo.
  const rotuloDe = (i: number) => fila?.rotulo_ejecucion ?? (i % 2 === 0 ? "Actividad" : "Experiencia")
  const carga = Array.isArray(fila?.carga) ? fila.carga : []
  const inicio = Date.parse(desde)
  const fin = Date.parse(hasta)
  const clases: AgendaClaseDto[] = []
  const actividades: AgendaActividadDto[] = []

  for (let ms = inicio; ms <= fin; ms += DIA_MS) {
    const dia = new Date(ms).getUTCDay()
    if (dia === 0 || dia === 6) continue
    const fecha = `${diaIso(ms)}T00:00:00.000Z`
    if (carga.length > 0 && diaIso(ms).endsWith(`-${FESTIVO_MMDD}`)) {
      const [c] = carga
      clases.push({
        fecha,
        hora_inicio: null,
        hora_fin: null,
        bloque: null,
        fk_tgrupo: c.fk_tgrupo,
        fk_tsede: SEDE,
        ...grupoDeCarga(c.grado_grupo),
        fk_tasignatura: c.fk_tasignatura,
        asignatura: c.asignatura,
        area: c.area,
        estado_sesion: null,
        dia_inhabil: true,
        dia_inhabil_tipo: "FESTIVO",
        dia_inhabil_motivo: "Inmaculada Concepción",
      })
      continue
    }
    carga.forEach((c, i) => {
      const hora = 7 + i
      const futura = ms > Date.now()
      clases.push({
        fecha,
        hora_inicio: `${diaIso(ms)}T${String(hora).padStart(2, "0")}:00:00.000Z`,
        hora_fin: `${diaIso(ms)}T${String(hora + 1).padStart(2, "0")}:00:00.000Z`,
        bloque: i + 1,
        fk_tgrupo: c.fk_tgrupo,
        fk_tsede: SEDE,
        ...grupoDeCarga(c.grado_grupo),
        fk_tasignatura: c.fk_tasignatura,
        asignatura: c.asignatura,
        area: c.area,
        estado_sesion: GRUPOS_DIARIA.has(c.fk_tgrupo)
          ? null
          : futura
            ? "SIN_ESTADO"
            : (ms / DIA_MS + i) % 3 === 0
              ? "PENDIENTE"
              : "REGISTRADA",
        dia_inhabil: false,
        dia_inhabil_tipo: null,
        dia_inhabil_motivo: null,
      })
    })
  }

  // Sin período elegido el backend aplica el último iniciado.
  const efectivo =
    PERIODOS.find((p) => p.pk === periodo) ?? [...PERIODOS].reverse().find((p) => p.inicio <= diaIso(Date.now())) ?? PERIODOS[0]

  carga.slice(0, ESTADOS_ACTIVIDAD.length).forEach((c, i) => {
    // Elegir un período deja la mitad de las actividades, para ver el filtro.
    if (periodo != null && i % 2 !== periodo % 2) return
    const inicioAct = inicio + i * DIA_MS
    actividades.push({
      fecha: `${diaIso(inicioAct)}T00:00:00.000Z`,
      fecha_inicio: `${diaIso(inicioAct)}T00:00:00.000Z`,
      fecha_cierre: `${diaIso(inicioAct + 2 * DIA_MS)}T00:00:00.000Z`,
      pk_tactividad: funcionario * 100 + i,
      titulo: `${rotuloDe(i)} de ${c.asignatura}`,
      fk_tgrupo: c.fk_tgrupo,
      ...grupoDeCarga(c.grado_grupo),
      fk_tasignatura: c.fk_tasignatura,
      asignatura: c.asignatura,
      area: c.area,
      estado: ESTADOS_ACTIVIDAD[i],
      fk_treferente_curricular: 1,
      rotulo_ejecucion: rotuloDe(i),
      nivel: "Educación básica y media",
    })
  })

  return {
    actividades,
    clases,
    resumen: {
      programadas: fila?.programadas ?? 0,
      en_curso: fila?.en_curso ?? 0,
      por_calificar: fila?.por_calificar ?? 0,
      retrasadas: fila?.retrasadas ?? 0,
      asistencias_pendientes: fila?.asistencias_pendientes ?? 0,
      docente_nombre: fila?.docente_nombre ?? null,
      fk_tperiodo_evaluacion: efectivo.pk,
      periodo_nombre: efectivo.nombre,
      periodo_inicio: `${efectivo.inicio}T00:00:00.000Z`,
      periodo_fin: `${efectivo.fin}T00:00:00.000Z`,
    },
  }
}

export const parametrosEficienciaDb: SeguimientoParametrosDto = {
  fk_testablecimiento: 1,
  dias_asistencia: 3,
  dias_evaluaciones: 3,
}
