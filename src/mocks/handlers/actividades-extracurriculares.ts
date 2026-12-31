import { delay, http, HttpResponse } from "msw"

import type {
  ActividadRow,
  CandidatoRow,
  GradoActividad,
  ParticipanteRow,
  ServicioSocialRow,
  ServicioSocialSesion,
  SesionAsistenteVista,
  SesionRow,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { nextId } from "@/mocks/db/next-id"

/**
 * Actividades extracurriculares y Servicio social (Gestión Estudiantil §6): datos de prueba con los ejemplos
 * del prototipo (Club de Ciencias con el cupo completo, servicio social con entidad externa…). En memoria:
 * recargar la página los deja como al principio.
 */

const BASE = "*/api/eval-col/gestion-estudiantil/actividades"
const BASE_SS = "*/api/eval-col/gestion-estudiantil/servicio-social"

const rows = (data: unknown[], init?: ResponseInit) => HttpResponse.json({ rows: data, outParams: {} }, init)
const error = (status: number, message: string) => HttpResponse.json({ message }, { status })

// La sede, la jornada y el período son los de la cascada de prueba de Gestión Estudiantil (mocks/db/informes).
const SEDE = { id: 1, nombre: "Sede Principal" }
const JORNADA = { id: 11, nombre: "Mañana" }
const PERIODO = { id: 100, nombre: "Año lectivo 2026" }

const TIPOS = [
  { pk: 9601, valor: "CIENTIFICA", nombre: "Científica" },
  { pk: 9602, valor: "ARTISTICA", nombre: "Artística" },
  { pk: 9603, valor: "DEPORTIVA", nombre: "Deportiva" },
  { pk: 9604, valor: "SERVICIO_SOCIAL", nombre: "Servicio social" },
]
const ESTADOS_PARTICIPACION = [
  { pk: 9611, valor: "INSCRITO", nombre: "Inscrito" },
  { pk: 9612, valor: "RETIRADO", nombre: "Retirado" },
  { pk: 9613, valor: "FINALIZO", nombre: "Finalizó" },
]
const RESPONSABLES = [
  { id: 501, nombre: "Javier Ramírez Castro", identificacion: "79456123" },
  { id: 502, nombre: "María López Pardo", identificacion: "52789456" },
  { id: 503, nombre: "Carolina Medina Ruiz", identificacion: "1018456789" },
]
const G = {
  sexto: { pk: 6, nombre: "Sexto" },
  septimo: { pk: 7, nombre: "Séptimo" },
  octavo: { pk: 8, nombre: "Octavo" },
  noveno: { pk: 9, nombre: "Noveno" },
  decimo: { pk: 10, nombre: "Décimo" },
  undecimo: { pk: 11, nombre: "Undécimo" },
} satisfies Record<string, GradoActividad>

interface ActividadMock {
  id: number
  nombre: string
  tipo: (typeof TIPOS)[number]
  responsable: (typeof RESPONSABLES)[number]
  grados: GradoActividad[]
  gradosTexto: string
  cupo: number | null
  inicio: string
  fin: string
  horario: string | null
  registraAsistencia: boolean
  entidad: string | null
  supervisor: string | null
  descripcion: string | null
  activa: boolean
}

const actividadesDb: ActividadMock[] = [
  {
    id: 1,
    nombre: "Club de Ciencias",
    tipo: TIPOS[0]!,
    responsable: RESPONSABLES[0]!,
    grados: [G.sexto, G.septimo, G.octavo, G.noveno],
    gradosTexto: "6° a 9°",
    cupo: 25,
    inicio: "2026-02-01",
    fin: "2027-06-30",
    horario: "Martes y jueves, 2:00 a 4:00 p. m.",
    registraAsistencia: true,
    entidad: null,
    supervisor: null,
    descripcion: "Experimentos y proyectos de ciencia para la feria institucional.",
    activa: true,
  },
  {
    id: 2,
    nombre: "Banda marcial",
    tipo: TIPOS[1]!,
    responsable: RESPONSABLES[1]!,
    grados: [G.sexto, G.septimo, G.octavo, G.noveno, G.decimo, G.undecimo],
    gradosTexto: "6° a 11°",
    cupo: 40,
    inicio: "2026-02-01",
    fin: "2026-11-27",
    horario: "Lunes y miércoles, 3:00 a 5:00 p. m.",
    registraAsistencia: true,
    entidad: null,
    supervisor: null,
    descripcion: null,
    activa: true,
  },
  {
    id: 3,
    nombre: "Alfabetización en la biblioteca",
    tipo: TIPOS[3]!,
    responsable: RESPONSABLES[0]!,
    grados: [G.decimo, G.undecimo],
    gradosTexto: "10° y 11°",
    cupo: 20,
    inicio: "2026-02-01",
    fin: "2027-06-30",
    horario: "Sábados 8:00 a 11:00 a. m.",
    registraAsistencia: true,
    entidad: null,
    supervisor: null,
    descripcion: "Apoyo a la lectura de niños de la comunidad.",
    activa: true,
  },
  {
    id: 4,
    nombre: "Apoyo en el Hospital San Rafael",
    tipo: TIPOS[3]!,
    responsable: RESPONSABLES[2]!,
    grados: [G.undecimo],
    gradosTexto: "11°",
    cupo: 1,
    inicio: "2026-03-01",
    fin: "2027-06-30",
    horario: "Sábados 8:00 a. m. a 12:00 m.",
    registraAsistencia: true,
    entidad: "Hospital San Rafael",
    supervisor: "Dra. Elena Prieto",
    descripcion: null,
    activa: true,
  },
  {
    id: 5,
    nombre: "Microfútbol",
    tipo: TIPOS[2]!,
    responsable: RESPONSABLES[0]!,
    grados: [G.octavo, G.noveno, G.decimo, G.undecimo],
    gradosTexto: "8° a 11°",
    cupo: 24,
    inicio: "2026-02-01",
    fin: "2026-06-30",
    horario: "Viernes, 2:00 a 4:00 p. m.",
    registraAsistencia: false,
    entidad: null,
    supervisor: null,
    descripcion: null,
    activa: false,
  },
]

// Estudiantes de prueba (id = matrícula).
const NOMBRES = [
  ["Ana Ruiz Gómez", "6°A"],
  ["Luis Pérez Rincón", "6°A"],
  ["Sara Gil Moreno", "7°B"],
  ["Tomás Díaz Arango", "7°B"],
  ["Mateo Rojas León", "8°A"],
  ["Lucía Herrera Pinto", "9°A"],
  ["Camila Vargas Torres", "11°A"],
  ["Juliana Mejía Soto", "11°A"],
  ["Valentina Rojas Díaz", "10°B"],
  ["Juan Esteban Mora", "11°B"],
  ["Isabella Vargas Ruiz", "10°A"],
  ["Samuel Ortiz Lara", "9°B"],
] as const
const ESTUDIANTES = NOMBRES.map(([nombre, gg], i) => ({
  matricula: 3001 + i,
  nombre,
  documento: String(1100200300 + i),
  gradoGrupo: gg,
}))
const est = (nombre: string) => ESTUDIANTES.find((e) => e.nombre.startsWith(nombre))!

interface ParticipanteMock {
  id: number
  actividad: number
  matricula: number
  fecha: string
  retiro: string | null
}

const participantesDb: ParticipanteMock[] = []
const inscribir = (actividad: number, matricula: number, fecha: string, retiro: string | null = null) =>
  participantesDb.push({ id: participantesDb.length + 1, actividad, matricula, fecha, retiro })

// Club de Ciencias: cupo de 25 completo (3 con nombre + 22 de relleno; el retirado no cuenta).
inscribir(1, est("Ana Ruiz").matricula, "2026-02-05")
inscribir(1, est("Luis Pérez").matricula, "2026-02-05", "2026-03-10")
inscribir(1, est("Sara Gil").matricula, "2026-04-15")
inscribir(1, est("Tomás Díaz").matricula, "2026-02-09")
for (let i = 0; i < 22; i++) inscribir(1, 4001 + i, "2026-02-12")
// Banda marcial: 32 de 40.
for (let i = 0; i < 32; i++) inscribir(2, 4101 + i, "2026-02-10")
// Alfabetización: 12 de 20.
inscribir(3, est("Juliana Mejía").matricula, "2026-02-07")
inscribir(3, est("Valentina Rojas").matricula, "2026-02-07")
inscribir(3, est("Juan Esteban").matricula, "2026-02-07")
for (let i = 0; i < 9; i++) inscribir(3, 4201 + i, "2026-02-14")
// Hospital San Rafael: 1 de 1.
inscribir(4, est("Juliana Mejía").matricula, "2026-03-02")
// Microfútbol: 20 de 24.
for (let i = 0; i < 20; i++) inscribir(5, 4301 + i, "2026-02-10")

/** Nombre de un estudiante de relleno (las matrículas 4xxx). */
const estudianteDe = (matricula: number) =>
  ESTUDIANTES.find((e) => e.matricula === matricula) ?? {
    matricula,
    nombre: `Estudiante ${matricula - 4000}`,
    documento: String(1100300000 + matricula),
    gradoGrupo: "8°A",
  }

const activos = (actividad: number) => participantesDb.filter((p) => p.actividad === actividad && p.retiro == null)

interface SesionMock {
  id: number
  actividad: number
  fecha: string
  duracion: number
  observacion: string | null
  soporte: { id: number; nombre: string } | null
  asistentes: { participante: number; horas: number }[]
  anulacion: { motivo: string; fecha: string } | null
}

const banderasSesion = (s: SesionMock) => ({
  anulada: s.anulacion != null,
  motivo_anulacion: s.anulacion?.motivo ?? null,
  puede_corregir: s.anulacion == null,
  puede_anular: s.anulacion == null,
})

const sesion = (
  id: number,
  actividad: number,
  fecha: string,
  duracion: number,
  faltan = 0,
  soporte: SesionMock["soporte"] = null,
): SesionMock => ({
  id,
  actividad,
  fecha,
  duracion,
  observacion: null,
  soporte,
  asistentes: activos(actividad)
    .slice(faltan)
    .map((p) => ({ participante: p.id, horas: duracion })),
  anulacion: null,
})

interface CuerpoSesion {
  FECHA: string
  DURACION_HORAS: number
  OBSERVACION?: string | null
  FK_ARCHIVO_SOPORTE?: number | null
  ASISTENTES: { participante: number; horas?: number | null }[]
}
const asistentesDe = (b: CuerpoSesion) =>
  b.ASISTENTES.map((x) => ({ participante: x.participante, horas: x.horas ?? Number(b.DURACION_HORAS) }))

const sesionesDb: SesionMock[] = [
  sesion(1, 1, "2026-05-11", 2, 1),
  sesion(2, 1, "2026-05-06", 2),
  sesion(3, 1, "2026-05-04", 1.5, 3),
  sesion(4, 3, "2026-05-02", 3),
  sesion(5, 4, "2026-05-09", 4, 0, { id: 9701, nombre: "reporte-supervisor-09-05.pdf" }),
  sesion(6, 4, "2026-04-25", 4, 0, { id: 9702, nombre: "reporte-supervisor-25-04.pdf" }),
]

const toRow = (a: ActividadMock, total: number): ActividadRow => ({
  id: a.id,
  nombre: a.nombre,
  fk_tlv_tipo: a.tipo.pk,
  tipo_valor: a.tipo.valor,
  tipo_nombre: a.tipo.nombre,
  descripcion: a.descripcion,
  fk_tfuncionario_responsable: a.responsable.id,
  responsable_nombre: a.responsable.nombre,
  fk_tperiodo_academico: PERIODO.id,
  periodo_nombre: PERIODO.nombre,
  fk_tsede: SEDE.id,
  sede_nombre: SEDE.nombre,
  fk_tlv_jornada: JORNADA.id,
  jornada_nombre: JORNADA.nombre,
  fecha_inicio: a.inicio,
  fecha_fin: a.fin,
  horario: a.horario,
  grados_texto: a.gradosTexto,
  inscritos: activos(a.id).length,
  cupo: a.cupo,
  registra_asistencia: a.registraAsistencia,
  entidad_externa: a.entidad,
  supervisor_externo: a.supervisor,
  esta_activa: a.activa,
  puede_editar: true,
  puede_cambiar_estado: true,
  puede_inscribir: a.activa,
  puede_retirar: true,
  puede_registrar_sesion: a.activa && a.registraAsistencia,
  total_count: total,
})

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

const pagina = <T,>(lista: T[], url: URL) => {
  const index = Number(url.searchParams.get("PAGEINDEX") ?? 0)
  const size = Number(url.searchParams.get("PAGESIZE") ?? 10) || 10
  return lista.slice(index * size, index * size + size)
}

// --- Servicio social -------------------------------------------------------------------------------------

const HORAS_REQUERIDAS = 80

/** Historial de cada estudiante: sus horas de las sesiones de servicio social más años anteriores. */
const historialPrevio: Record<number, ServicioSocialSesion[]> = {
  [est("Camila Vargas").matricula]: [
    { fecha: "2025-11-14", actividad: "Huerta escolar", entidad_externa: null, horas: 50, responsable: RESPONSABLES[0]!.nombre, anio: 2025 },
    { fecha: "2026-04-18", actividad: "Alfabetización en la biblioteca", entidad_externa: null, horas: 30, responsable: RESPONSABLES[0]!.nombre, anio: 2026 },
  ],
  [est("Juliana Mejía").matricula]: [
    { fecha: "2025-11-14", actividad: "Huerta escolar", entidad_externa: null, horas: 49, responsable: RESPONSABLES[0]!.nombre, anio: 2025 },
  ],
  [est("Valentina Rojas").matricula]: [
    { fecha: "2026-03-21", actividad: "Alfabetización en la biblioteca", entidad_externa: null, horas: 27, responsable: RESPONSABLES[0]!.nombre, anio: 2026 },
  ],
  [est("Juan Esteban").matricula]: [
    { fecha: "2025-10-10", actividad: "Huerta escolar", entidad_externa: null, horas: 42, responsable: RESPONSABLES[0]!.nombre, anio: 2025 },
  ],
}
const SERVICIO_SOCIAL = ["Camila Vargas", "Juliana Mejía", "Valentina Rojas", "Juan Esteban", "Isabella Vargas"].map(est)

function historialDe(matricula: number): ServicioSocialSesion[] {
  const deSesiones = sesionesDb.flatMap((s) => {
    const a = actividadesDb.find((x) => x.id === s.actividad)!
    if (a.tipo.valor !== "SERVICIO_SOCIAL" || s.anulacion) return []
    return s.asistentes
      .filter((x) => participantesDb.find((p) => p.id === x.participante)?.matricula === matricula)
      .map((x) => ({
        fecha: s.fecha,
        actividad: a.nombre,
        entidad_externa: a.entidad,
        horas: x.horas,
        responsable: a.responsable.nombre,
        anio: Number(s.fecha.slice(0, 4)),
      }))
  })
  return [...deSesiones, ...(historialPrevio[matricula] ?? [])].sort((a, b) => b.fecha.localeCompare(a.fecha))
}

function servicioSocialDe(e: (typeof ESTUDIANTES)[number]) {
  const horas = historialDe(e.matricula).reduce((t, s) => t + s.horas, 0)
  return { horas, estado: horas >= HORAS_REQUERIDAS ? ("CUMPLIDO" as const) : ("EN_CURSO" as const) }
}

export const actividadesExtracurricularesHandlers = [
  // Catálogos del módulo (antes que el genérico de /select/:categoria).
  http.get("*/api/eval-col/select/TIPO_ACTIVIDAD_EXTRA", async () => {
    await delay(100)
    return HttpResponse.json({ rows: TIPOS.map((t) => ({ pk_lista_valor: t.pk, nombre: t.nombre, valor: t.valor, accion: null })) })
  }),
  http.get("*/api/eval-col/select/ESTADO_PARTICIPACION_EXTRA", async () => {
    await delay(100)
    return HttpResponse.json({
      rows: ESTADOS_PARTICIPACION.map((t) => ({ pk_lista_valor: t.pk, nombre: t.nombre, valor: t.valor, accion: null })),
    })
  }),

  // --- Rutas estáticas antes que /actividades/:id ---
  http.get(`${BASE}/responsables`, async ({ request }) => {
    await delay(120)
    const texto = normalizar(new URL(request.url).searchParams.get("SEARCH") ?? "")
    return rows(RESPONSABLES.filter((r) => normalizar(r.nombre).includes(texto)))
  }),

  http.get(`${BASE}/sesiones/:id`, async ({ params }) => {
    await delay(150)
    const s = sesionesDb.find((x) => x.id === Number(params.id))
    if (!s) return error(404, "No se encontró la sesión.")
    const a = actividadesDb.find((x) => x.id === s.actividad)!
    const asistentes: SesionAsistenteVista[] = s.asistentes.map((x) => {
      const p = participantesDb.find((y) => y.id === x.participante)!
      const e = estudianteDe(p.matricula)
      return { participante: p.id, fk_tmatricula: p.matricula, estudiante: e.nombre, estudiante_documento: e.documento, horas: x.horas }
    })
    return rows([
      {
        id: s.id,
        fk_tactividad: a.id,
        actividad: a.nombre,
        fecha: s.fecha,
        duracion_horas: s.duracion,
        observacion: s.observacion,
        fk_tarchivo_soporte: s.soporte?.id ?? null,
        servicio_social: a.tipo.valor === "SERVICIO_SOCIAL",
        inscritos: activos(a.id).length,
        asistentes,
        ...banderasSesion(s),
        anulada_en: s.anulacion?.fecha ?? null,
      },
    ])
  }),

  http.put(`${BASE}/sesiones/:id`, async ({ params, request }) => {
    await delay(300)
    const s = sesionesDb.find((x) => x.id === Number(params.id))
    if (!s) return error(404, "No se encontró la sesión.")
    if (s.anulacion) return error(400, "La sesión está anulada y ya no se puede corregir ni volver a anular")
    const b = (await request.json()) as CuerpoSesion
    s.fecha = b.FECHA
    s.duracion = Number(b.DURACION_HORAS)
    s.observacion = b.OBSERVACION ?? null
    if (b.FK_ARCHIVO_SOPORTE) s.soporte = { id: Number(b.FK_ARCHIVO_SOPORTE), nombre: "soporte-sesion.pdf" }
    s.asistentes = asistentesDe(b)
    const a = actividadesDb.find((x) => x.id === s.actividad)!
    return rows([{ resultado: { id: s.id, asistentes: s.asistentes.length, servicio_social: a.tipo.valor === "SERVICIO_SOCIAL" } }])
  }),

  http.put(`${BASE}/sesiones/:id/anular`, async ({ params, request }) => {
    await delay(200)
    const s = sesionesDb.find((x) => x.id === Number(params.id))
    if (!s) return error(404, "No se encontró la sesión.")
    if (s.anulacion) return error(400, "La sesión está anulada y ya no se puede corregir ni volver a anular")
    const motivo = String(((await request.json()) as { MOTIVO?: string }).MOTIVO ?? "").trim()
    if (!motivo) return error(400, "El motivo de la anulación es obligatorio y no puede superar los 500 caracteres")
    s.anulacion = { motivo, fecha: new Date().toISOString() }
    return rows([{ id: s.id }])
  }),

  http.put(`${BASE}/participantes/:id/retirar`, async ({ params }) => {
    await delay(200)
    const p = participantesDb.find((x) => x.id === Number(params.id))
    if (!p) return error(404, "No se encontró el participante.")
    p.retiro = new Date().toISOString().slice(0, 10)
    return rows([{ id: p.id }])
  }),

  http.post("*/api/files/eval-col/gestion-estudiantil/actividades/soporte", async () => {
    await delay(300)
    return rows([{ pk_tarchivo: nextId(sesionesDb.map((s) => s.soporte?.id ?? 0), 9703) }])
  }),

  // --- Listado ---
  http.get(BASE, async ({ request }) => {
    await delay(150)
    const url = new URL(request.url)
    const q = url.searchParams
    const texto = normalizar(q.get("SEARCH") ?? "")
    const tipo = q.get("TIPO")
    const responsable = q.get("RESPONSABLE")
    const estado = q.get("ESTADO")
    const lista = actividadesDb.filter(
      (a) =>
        normalizar(a.nombre).includes(texto) &&
        (!tipo || String(a.tipo.pk) === tipo) &&
        (!responsable || String(a.responsable.id) === responsable) &&
        (!estado || (estado === "ACTIVA") === a.activa),
    )
    return rows(pagina(lista, url).map((a) => toRow(a, lista.length)))
  }),

  http.post(BASE, async ({ request }) => {
    await delay(250)
    const b = (await request.json()) as Record<string, unknown>
    const nombre = String(b.NOMBRE ?? "").trim()
    if (actividadesDb.some((a) => normalizar(a.nombre) === normalizar(nombre)))
      return error(409, `Ya existe la actividad ${nombre} en el Período Académico.`)
    const tipo = TIPOS.find((t) => t.pk === Number(b.FK_TIPO)) ?? TIPOS[0]!
    const grados = (Array.isArray(b.GRADOS) ? (b.GRADOS as number[]) : []).map((pk) => ({ pk, nombre: `Grado ${pk}` }))
    const id = nextId(actividadesDb.map((a) => a.id), 6)
    actividadesDb.unshift({
      id,
      nombre,
      tipo,
      responsable: RESPONSABLES.find((r) => r.id === Number(b.FK_RESPONSABLE)) ?? RESPONSABLES[0]!,
      grados,
      gradosTexto: grados.map((g) => g.nombre).join(", "),
      cupo: b.CUPO == null ? null : Number(b.CUPO),
      inicio: String(b.FECHA_INICIO),
      fin: String(b.FECHA_FIN),
      horario: (b.HORARIO as string) || null,
      registraAsistencia: Boolean(b.REGISTRA_ASISTENCIA),
      entidad: (b.ENTIDAD_EXTERNA as string) || null,
      supervisor: (b.SUPERVISOR_EXTERNO as string) || null,
      descripcion: (b.DESCRIPCION as string) || null,
      activa: b.ESTA_ACTIVA !== false,
    })
    return rows([{ id }])
  }),

  // --- Una actividad ---
  http.get(`${BASE}/:id`, async ({ params }) => {
    await delay(150)
    const a = actividadesDb.find((x) => x.id === Number(params.id))
    if (!a) return error(404, "No se encontró la actividad.")
    const { total_count: _, ...fila } = toRow(a, 1)
    return rows([{ datos: { ...fila, grados: a.grados } }])
  }),

  http.put(`${BASE}/:id`, async ({ params, request }) => {
    await delay(250)
    const a = actividadesDb.find((x) => x.id === Number(params.id))
    if (!a) return error(404, "No se encontró la actividad.")
    const b = (await request.json()) as Record<string, unknown>
    a.nombre = String(b.NOMBRE ?? a.nombre).trim()
    a.tipo = TIPOS.find((t) => t.pk === Number(b.FK_TIPO)) ?? a.tipo
    a.responsable = RESPONSABLES.find((r) => r.id === Number(b.FK_RESPONSABLE)) ?? a.responsable
    a.inicio = String(b.FECHA_INICIO ?? a.inicio)
    a.fin = String(b.FECHA_FIN ?? a.fin)
    a.horario = (b.HORARIO as string) || null
    a.cupo = b.CUPO == null ? null : Number(b.CUPO)
    a.registraAsistencia = Boolean(b.REGISTRA_ASISTENCIA)
    a.entidad = (b.ENTIDAD_EXTERNA as string) || null
    a.supervisor = (b.SUPERVISOR_EXTERNO as string) || null
    a.descripcion = (b.DESCRIPCION as string) || null
    return rows([{ id: a.id }])
  }),

  http.put(`${BASE}/:id/estado`, async ({ params, request }) => {
    await delay(200)
    const a = actividadesDb.find((x) => x.id === Number(params.id))
    if (!a) return error(404, "No se encontró la actividad.")
    const b = (await request.json()) as { ESTADO?: string }
    a.activa = b.ESTADO === "ACTIVA"
    return rows([{ id: a.id }])
  }),

  http.get(`${BASE}/:id/participantes`, async ({ params, request }) => {
    await delay(150)
    const url = new URL(request.url)
    const texto = normalizar(url.searchParams.get("SEARCH") ?? "")
    const estado = url.searchParams.get("ESTADO")
    const fin = actividadesDb.find((a) => a.id === Number(params.id))?.fin ?? ""
    const terminada = fin < new Date().toISOString().slice(0, 10)
    const lista = participantesDb
      .filter((p) => p.actividad === Number(params.id))
      .map((p): Omit<ParticipanteRow, "total_count"> => {
        const e = estudianteDe(p.matricula)
        const [estado_valor, estado_nombre] =
          p.retiro != null ? ["RETIRADO", "Retirado"] : terminada ? ["FINALIZO", "Finalizó"] : ["INSCRITO", "Inscrito"]
        return {
          id: p.id,
          fk_tmatricula: p.matricula,
          estudiante_nombre: e.nombre,
          estudiante_documento: e.documento,
          grado_grupo: e.gradoGrupo,
          fecha_inscripcion: p.fecha,
          fecha_retiro: p.retiro,
          estado_valor,
          estado_nombre,
        }
      })
      .filter((p) => normalizar(p.estudiante_nombre).includes(texto) && (!estado || p.estado_valor === estado))
    return rows(pagina(lista, url).map((p) => ({ ...p, total_count: lista.length })))
  }),

  http.get(`${BASE}/:id/candidatos`, async ({ params, request }) => {
    await delay(150)
    const texto = normalizar(new URL(request.url).searchParams.get("SEARCH") ?? "")
    const ya = new Set(activos(Number(params.id)).map((p) => p.matricula))
    const lista: CandidatoRow[] = ESTUDIANTES.filter((e) => !ya.has(e.matricula) && normalizar(e.nombre).includes(texto)).map(
      (e) => ({ id: e.matricula, estudiante_nombre: e.nombre, estudiante_documento: e.documento, grado_grupo: e.gradoGrupo }),
    )
    return rows(lista)
  }),

  http.post(`${BASE}/:id/participantes`, async ({ params, request }) => {
    await delay(250)
    const a = actividadesDb.find((x) => x.id === Number(params.id))
    if (!a) return error(404, "No se encontró la actividad.")
    if (a.cupo != null && activos(a.id).length >= a.cupo)
      return error(400, `La actividad ${a.nombre} tiene su cupo completo (${a.cupo} estudiantes).`)
    const b = (await request.json()) as { FK_MATRICULA?: number; FECHA_INSCRIPCION?: string }
    const id = nextId(participantesDb.map((p) => p.id), 1)
    participantesDb.push({ id, actividad: a.id, matricula: Number(b.FK_MATRICULA), fecha: String(b.FECHA_INSCRIPCION), retiro: null })
    return rows([{ id }])
  }),

  http.get(`${BASE}/:id/sesiones`, async ({ params, request }) => {
    await delay(150)
    const url = new URL(request.url)
    const actividad = Number(params.id)
    const lista = sesionesDb
      .filter((s) => s.actividad === actividad)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .map(
        (s): Omit<SesionRow, "total_count"> => ({
          id: s.id,
          fecha: s.fecha,
          duracion_horas: s.duracion,
          asistentes: s.asistentes.length,
          inscritos: activos(actividad).length,
          fk_tarchivo_soporte: s.soporte?.id ?? null,
          soporte_nombre: s.soporte?.nombre ?? null,
          observacion: s.observacion,
          ...banderasSesion(s),
        }),
      )
    return rows(pagina(lista, url).map((s) => ({ ...s, total_count: lista.length })))
  }),

  http.post(`${BASE}/:id/sesiones`, async ({ params, request }) => {
    await delay(300)
    const a = actividadesDb.find((x) => x.id === Number(params.id))
    if (!a) return error(404, "No se encontró la actividad.")
    const b = (await request.json()) as CuerpoSesion
    if (a.entidad && !b.FK_ARCHIVO_SOPORTE) return error(400, "Adjunte el soporte de la sesión.")
    const id = nextId(sesionesDb.map((s) => s.id), 1)
    sesionesDb.push({
      id,
      actividad: a.id,
      fecha: b.FECHA,
      duracion: Number(b.DURACION_HORAS),
      observacion: b.OBSERVACION ?? null,
      soporte: b.FK_ARCHIVO_SOPORTE ? { id: Number(b.FK_ARCHIVO_SOPORTE), nombre: "soporte-sesion.pdf" } : null,
      asistentes: asistentesDe(b),
      anulacion: null,
    })
    return rows([{ resultado: { id, asistentes: b.ASISTENTES.length, servicio_social: a.tipo.valor === "SERVICIO_SOCIAL" } }])
  }),

  // --- Servicio social ---
  http.get(`${BASE_SS}/opciones/grados`, async () => {
    await delay(100)
    return rows([
      { pk: 10, nombre: "Décimo" },
      { pk: 11, nombre: "Undécimo" },
    ])
  }),

  http.get(`${BASE_SS}/parametros`, async () => {
    await delay(100)
    return rows([
      {
        grados: [
          { pk: 10, valor: "10", nombre: "Décimo" },
          { pk: 11, valor: "11", nombre: "Undécimo" },
        ],
      },
    ])
  }),

  http.get(`${BASE_SS}/estudiante/:matricula`, async ({ params }) => {
    await delay(150)
    const e = SERVICIO_SOCIAL.find((x) => x.matricula === Number(params.matricula))
    if (!e) return error(404, "No se encontró el estudiante.")
    const { horas, estado } = servicioSocialDe(e)
    return rows([
      {
        id: e.matricula,
        estudiante: e.nombre,
        estudiante_documento: e.documento,
        grado_grupo: e.gradoGrupo,
        horas,
        horas_requeridas: HORAS_REQUERIDAS,
        faltan: HORAS_REQUERIDAS - horas,
        estado,
        sesiones: historialDe(e.matricula),
        puede_certificar: estado === "CUMPLIDO",
      },
    ])
  }),

  http.get(BASE_SS, async ({ request }) => {
    await delay(150)
    const url = new URL(request.url)
    const texto = normalizar(url.searchParams.get("SEARCH") ?? "")
    const estado = url.searchParams.get("ESTADO")
    // Sede y jornada: las columnas nuevas del listado (versiones viejas del tipo no las tienen).
    const lista = SERVICIO_SOCIAL.map((e): Omit<ServicioSocialRow, "total_count" | "sede_nombre" | "jornada_nombre"> & { sede_nombre: string; jornada_nombre: string } => {
      const { horas, estado } = servicioSocialDe(e)
      return {
        id: e.matricula,
        fk_testudiante: e.matricula,
        estudiante_nombre: e.nombre,
        estudiante_documento: e.documento,
        grado_grupo: e.gradoGrupo,
        sede_nombre: SEDE.nombre,
        jornada_nombre: JORNADA.nombre,
        fk_tgrado: e.gradoGrupo.startsWith("11") ? 11 : 10,
        horas,
        horas_requeridas: HORAS_REQUERIDAS,
        estado,
        puede_certificar: estado === "CUMPLIDO",
      }
    }).filter((e) => normalizar(e.estudiante_nombre).includes(texto) && (!estado || e.estado === estado))
    return rows(pagina(lista, url).map((e) => ({ ...e, total_count: lista.length })))
  }),
]
