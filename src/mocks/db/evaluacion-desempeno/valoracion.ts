/**
 * Valoraciones, valoración preliminar, notificación y plan de desarrollo en memoria (D.2.FIC.5 a 20, fase 3b; contrato
 * §4.6 a §4.9). Como `ficha.ts`, completa las evaluaciones de `evaluaciones.ts` (la entidad central) con
 * `completarEvaluaciones`, así `reiniciarEvaluaciones()` las restaura; las evaluaciones nuevas los reciben al primer uso
 * (`valoracionesDe`, `planDe`).
 *
 * Los puntajes se guardan por competencia; promedios, calificaciones y nivel se calculan al responder con las reglas
 * de `lib/valoracion.ts` (las mismas de la vista previa del front). Los pesos de cada valoración salen del cronograma
 * de la configuración del año y calendario del ciclo (D.5.CRO.1: Valoración I 40 % y final 60 %).
 *
 * ## Personas con datos propios (IE Central, ciclo 2026)
 *
 * | Evaluación | Estado | Lo que sale en pantalla |
 * |---|---|---|
 * | Juan Ramírez (501) | En seguimiento | Valoración I registrada (80,00 · 73,33 → 78,00) y la final en borrador con las cifras de D.2.FIC.5 (85,00 · 75,00 → 82; final 80, Satisfactorio). Preliminar de Carmen Medina enviada el 12/09/2026 (D.2.FIC.20a). Autorizó la notificación electrónica el 28/11/2026 · 09:12. |
 * | Sandra Pineda (506) | En seguimiento | Valoración I registrada (56) y la final en borrador (52,00 · 58,00 → 53,80; final 55, No satisfactorio, D.2.FIC.5a). Venía de un No satisfactorio en 2025 (`planAnterior`): al registrar sale el aviso de la segunda consecutiva (D.2.FIC.15). Tiene una solicitud sobre el evaluador sin decidir, que bloquea el registro hasta que se decida (fase 5). |
 * | Marcela Torres (504) | En seguimiento | Su apoyo (Luis Herrera) no ha enviado la preliminar: estado vacío de D.2.FIC.20b. |
 * | Carmen Medina (502) | Valorada | Autorizó la notificación electrónica: lista para notificar por cualquiera de los tres tipos (D.2.FIC.7b y 16b). |
 * | Luis Herrera (508) | Valorada | Sin autorización electrónica: lista para notificar en persona (D.2.FIC.7 y 16). |
 * | 1.ª valorada generada | Valorada | Citación personal del 27/11/2026 a la que no asistió: lista para notificar por edicto (D.2.FIC.7a y 16a). |
 * | 2.ª valorada generada | Valorada | Citación del 02/12/2026 · 09:00 en Rectoría sin registrar si asistió: «Asistió» ya se puede registrar. |
 * | 3.ª valorada generada | Valorada | Edicto fijado el 02/12/2026, desfijación el 17/12/2026 (10 días hábiles, sin el festivo del 8 de diciembre). |
 * | 1.ª notificada generada (docente) | Notificada | Plan de desarrollo En concertación con las tres acciones de D.2.FIC.8 (una En curso con un avance). |
 *
 * Las demás: valoraciones registradas con puntajes generados si ya pasaron de En seguimiento (y la Valoración I de las
 * que siguen En seguimiento), notificación personal con asistencia en las notificadas o más adelante.
 */
import type { EstadoAccionPlan, EstadoEvaluacion, TipoNotificacion, TipoValoracion } from "@/features/evaluacion-desempeno/api/types"
import { calcularValoracion, calificacionFinal, nivelDe } from "@/features/evaluacion-desempeno/lib/valoracion"
import { CICLO_IE_CENTRAL_2026, ciclosDb, type CicloMock } from "@/mocks/db/evaluacion-desempeno/ciclos"
import { cronogramasDb, parametrosDb } from "@/mocks/db/evaluacion-desempeno/configuracion"
import { completarEvaluaciones, EVALUACION, evaluacionesDb, type EvaluacionMock } from "@/mocks/db/evaluacion-desempeno/evaluaciones"
import { competenciasDe, fichaDe, type AutoriaMock } from "@/mocks/db/evaluacion-desempeno/ficha"

export interface CompetenciaEscritaMock {
  competenciaId: number
  puntaje: number | null
  sustento: string
  /** Ids de evidencias de la carpeta. */
  evidencias: number[]
}

export interface ValoracionMock {
  id: number
  etapaId: number
  nombre: string
  tipo: TipoValoracion
  /** Peso en la calificación final (%, del cronograma). */
  peso: number
  inicio: string
  fin: string
  estado: "BORRADOR" | "REGISTRADA"
  registradaEl: string | null
  competencias: CompetenciaEscritaMock[]
  observaciones: string | null
  /** Copia de la preliminar que se puede deshacer, con el borrador que había antes (D.2.FIC.5a-bis y 5b). */
  base: { autor: string; copiadaEl: string; anterior: { competencias: CompetenciaEscritaMock[]; observaciones: string | null } } | null
}

/** Preliminar del apoyo: el borrador que escribe y lo último que envió (lo único que ve el evaluador). */
export interface PreliminarMock {
  autor: string
  borrador: CompetenciaEscritaMock[]
  enviada: { competencias: CompetenciaEscritaMock[]; el: string } | null
}

export interface NotificacionMock {
  id: number
  tipo: TipoNotificacion
  registradaEl: string
  fechaHora: string | null
  lugar: string | null
  asistio: boolean | null
  fijacion: string | null
  desfijacion: string | null
  enviadaEl: string | null
  correo: string | null
  abiertaEl: string | null
}

/** Autorización de la notificación electrónica: la da el evaluado en Mi evaluación (D.6.MIE.1, fase 4). */
export interface AutorizacionElectronicaMock {
  autoriza: boolean
  autorizadaEl: string | null
  correo: string
}

export interface AvanceMock {
  fecha: string
  estado: EstadoAccionPlan
  avance: string
  por: AutoriaMock
}

export interface AccionMock {
  id: number
  competenciaId: number
  competencia: string
  accion: string
  responsable: string
  fechaLimite: string
  concertacion: "EN_CONCERTACION" | "CONCERTADO" | "DEVUELTO"
  estado: EstadoAccionPlan
  observaciones: string | null
  creada: string
  avances: AvanceMock[]
}

export interface PlanMock {
  acciones: AccionMock[]
  cerradoEl: string | null
}

// --- Días hábiles (Regla 9) -----------------------------------------------------------------------------------

/** Festivos de Colombia de 2026 y 2027 (el back usa el calendario de festivos de la entidad, pregunta 5). */
const FESTIVOS = new Set([
  "2026-01-01", "2026-01-12", "2026-03-23", "2026-04-02", "2026-04-03", "2026-05-01", "2026-05-18", "2026-06-08", "2026-06-15",
  "2026-06-29", "2026-07-20", "2026-08-07", "2026-08-17", "2026-10-12", "2026-11-02", "2026-11-16", "2026-12-08", "2026-12-25",
  "2027-01-01", "2027-01-11", "2027-03-22", "2027-03-25", "2027-03-26", "2027-05-01", "2027-05-10", "2027-05-31", "2027-06-07",
  "2027-07-05", "2027-07-20", "2027-08-07", "2027-08-16", "2027-10-18", "2027-11-01", "2027-11-15", "2027-12-08", "2027-12-25",
])

/**
 * Suma `n` días hábiles a una fecha, sin contarla (lunes a viernes, sin festivos). 02/12/2026 + 10 = 17/12/2026: el
 * 8 de diciembre es festivo (D.2.FIC.16a; el PDF del edicto dice 16/12, pregunta 5).
 */
export function sumarDiasHabiles(fecha: string, n: number): string {
  const d = new Date(`${fecha.slice(0, 10)}T12:00:00Z`)
  let faltan = n
  while (faltan > 0) {
    d.setUTCDate(d.getUTCDate() + 1)
    const iso = d.toISOString().slice(0, 10)
    const dia = d.getUTCDay()
    if (dia !== 0 && dia !== 6 && !FESTIVOS.has(iso)) faltan--
  }
  return d.toISOString().slice(0, 10)
}

// --- Valoraciones del ciclo -----------------------------------------------------------------------------------

const cicloDe = (e: EvaluacionMock) => ciclosDb.find((c) => c.id === e.cicloId) as CicloMock | undefined
const ROMANOS = ["I", "II", "III"]

/** Pesos del cronograma de la configuración para el año y calendario del ciclo; sin él, 40/60 (o 100 sin intermedias). */
function pesos(c: CicloMock | undefined, intermedias: number): number[] {
  const crono = cronogramasDb.find((x) => x.anio === c?.anio && x.calendario === c?.calendario)
  const deCrono = crono?.etapas
    .filter((x) => x.tipo === "VALORACION_INTERMEDIA" || x.tipo === "VALORACION_FINAL")
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .map((x) => x.peso ?? 0)
  if (deCrono && deCrono.length === intermedias + 1) return deCrono
  if (!intermedias) return [100]
  const cadaUna = Math.floor(40 / intermedias)
  return [...Array.from({ length: intermedias }, () => cadaUna), 100 - cadaUna * intermedias]
}

/** Valoraciones vacías del ciclo (una por etapa de valoración), con las competencias del protocolo congelado. */
function valoracionesVacias(e: EvaluacionMock): ValoracionMock[] {
  const c = cicloDe(e)
  const etapas = (c?.cronograma.etapas ?? [])
    .filter((x) => x.tipo === "VALORACION_INTERMEDIA" || x.tipo === "VALORACION_FINAL")
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
  const intermedias = etapas.filter((x) => x.tipo === "VALORACION_INTERMEDIA").length
  const p = pesos(c, intermedias)
  let k = 0
  return etapas.map((x, i) => ({
    id: e.id * 100 + i + 1,
    etapaId: x.id,
    nombre: x.tipo === "VALORACION_FINAL" ? "Valoración final" : `Valoración ${ROMANOS[k++] ?? k}`,
    tipo: x.tipo as TipoValoracion,
    peso: p[i] ?? 0,
    inicio: x.inicio,
    fin: x.fin,
    estado: "BORRADOR",
    registradaEl: null,
    competencias: competenciasDe(e).map((comp) => ({ competenciaId: comp.id, puntaje: null, sustento: "", evidencias: [] })),
    observaciones: null,
    base: null,
  }))
}

/** Las valoraciones de una evaluación, creadas vacías si es nueva o si se reincorporó (las excluidas no tienen). */
export function valoracionesDe(e: EvaluacionMock): ValoracionMock[] {
  if (!e.valoraciones?.length) e.valoraciones = e.estado === "EXCLUIDA" ? [] : valoracionesVacias(e)
  return e.valoraciones
}

export function planDe(e: EvaluacionMock): PlanMock {
  e.plan ??= { acciones: [], cerradoEl: null }
  return e.plan
}

/** Peso relativo de cada competencia en el protocolo congelado. */
export const pesoRelativo = (e: EvaluacionMock, competenciaId: number) => competenciasDe(e).find((c) => c.id === competenciaId)?.peso ?? 1

/** Promedios y calificación de una valoración con las reglas de `lib/valoracion.ts`. */
export function calculoDe(e: EvaluacionMock, v: ValoracionMock) {
  const protocolo = competenciasDe(e)
  return calcularValoracion(
    v.competencias.map((c) => {
      const comp = protocolo.find((x) => x.id === c.competenciaId)
      return { tipo: comp?.tipo ?? "FUNCIONAL", peso: comp?.peso ?? 1, puntaje: c.puntaje }
    }),
  )
}

/** Calificación final y nivel de la evaluación (con lo escrito en los borradores: es la vista del evaluador). */
export function resultadoDe(e: EvaluacionMock) {
  const final = calificacionFinal(valoracionesDe(e).map((v) => ({ peso: v.peso, calificacion: calculoDe(e, v).calificacion })))
  return { calificacionFinal: final, nivel: nivelDe(final) }
}

/** Nivel del ciclo anterior: el del plan anterior (Sandra Pineda) o el de su evaluación del ciclo anterior. */
export function nivelAnterior(e: EvaluacionMock): string | null {
  if (e.planAnterior?.nivel) return e.planAnterior.nivel
  const c = cicloDe(e)
  const previa = evaluacionesDb.find((x) => {
    const cx = cicloDe(x)
    return x.funcionario.id === e.funcionario.id && cx?.tipo === c?.tipo && cx?.anio === (c?.anio ?? 0) - 1 && x.estado !== "EXCLUIDA"
  })
  if (!previa || !valoracionesDe(previa).every((v) => v.estado === "REGISTRADA")) return null
  return resultadoDe(previa).nivel
}

// --- Datos ----------------------------------------------------------------------------------------------------

const DESDE_VALORADA: EstadoEvaluacion[] = ["VALORADA", "NOTIFICADA", "EN_RECURSO", "EN_FIRME"]
const DESDE_NOTIFICADA: EstadoEvaluacion[] = ["NOTIFICADA", "EN_RECURSO", "EN_FIRME"]

let siguienteNotificacion = 9000
let siguienteAccion = 9500
export const nuevoIdNotificacion = () => siguienteNotificacion++
export const nuevoIdAccion = () => siguienteAccion++

/** Id de la evidencia de la carpeta cuya descripción contiene el texto. */
const evidencia = (e: EvaluacionMock, texto: string) => fichaDe(e).evidencias.find((x) => x.descripcion.includes(texto))?.id

/** Escribe una valoración: puntaje, sustento y evidencias por nombre de competencia. */
function escribir(e: EvaluacionMock, v: ValoracionMock, datos: Record<string, [number, string, (number | undefined)[]?]>) {
  const protocolo = competenciasDe(e)
  for (const c of v.competencias) {
    const nombre = protocolo.find((x) => x.id === c.competenciaId)?.nombre ?? ""
    const d = datos[nombre]
    if (!d) continue
    c.puntaje = d[0]
    c.sustento = d[1]
    c.evidencias = (d[2] ?? []).filter((x): x is number => x != null)
  }
}

const registrar = (v: ValoracionMock, el: string) => Object.assign(v, { estado: "REGISTRADA", registradaEl: el })

/** Puntajes generados (determinísticos) alrededor de una base por evaluación. */
function generar(e: EvaluacionMock, v: ValoracionMock, k: number) {
  const base = e.id % 17 === 0 ? 52 : 64 + ((e.id * 7 + k * 3) % 30)
  v.competencias.forEach((c, i) => {
    c.puntaje = Math.max(1, Math.min(100, base + ((i * 5 + e.id) % 7) - 3))
    c.sustento = "Cumple con lo esperado en la competencia según las evidencias de la carpeta y los seguimientos."
  })
}

const SUSTENTOS_JUAN_FINAL: Record<string, string> = {
  "Gestión académica": "Planea y evalúa con rúbricas comunes; entrega oportuna.",
  "Gestión administrativa": "Registra asistencia y notas en los plazos.",
  Liderazgo: "Lidera proyectos del área con apoyo del equipo.",
  "Trabajo en equipo": "Participa en las jornadas de planeación del área y comparte sus materiales.",
  Comunicación: "Se comunica con claridad con estudiantes y familias; falta el registro de las citaciones.",
}

function datosJuan(e: EvaluacionMock) {
  const [v1, final] = valoracionesDe(e)
  const plan = evidencia(e, "Plan de aula")
  const visita = evidencia(e, "visita al grupo 7A")
  const acta = evidencia(e, "Acta de la reunión")
  escribir(e, v1, {
    "Gestión académica": [80, "Entrega los planes de aula a tiempo; las rúbricas aún no son comunes al área.", [plan]],
    "Gestión administrativa": [80, "Registra asistencia y notas dentro de los plazos del período."],
    Liderazgo: [72, "Participa en el área, pero aún no lidera proyectos propios."],
    "Trabajo en equipo": [74, "Colabora con los docentes del grado en las actividades comunes."],
    Comunicación: [74, "Atiende a las familias en los horarios previstos."],
  })
  registrar(v1, "2026-10-14")
  // D.2.FIC.5: 88 y 79 con pesos 2 y 1 dan el promedio funcional de 85,00; 75, 78 y 72 dan el comportamental de 75,00.
  escribir(e, final, {
    "Gestión académica": [88, SUSTENTOS_JUAN_FINAL["Gestión académica"], [plan]],
    "Gestión administrativa": [79, SUSTENTOS_JUAN_FINAL["Gestión administrativa"]],
    Liderazgo: [75, SUSTENTOS_JUAN_FINAL.Liderazgo, [acta]],
    "Trabajo en equipo": [78, SUSTENTOS_JUAN_FINAL["Trabajo en equipo"]],
    Comunicación: [72, SUSTENTOS_JUAN_FINAL.Comunicación],
  })
  // D.2.FIC.20a: la preliminar de Carmen Medina, enviada el 12/09/2026.
  const preliminar = valoracionesVacias(e)[0].competencias
  const tmp = { ...final, competencias: preliminar }
  escribir(e, tmp, {
    "Gestión académica": [85, "Planea con rúbricas comunes y entrega los planes de aula en los plazos; se observa mejora en la retroalimentación.", [plan, visita]],
    "Gestión administrativa": [80, "Registra asistencia y notas dentro de los plazos del Calendario Académico."],
    Liderazgo: [72, "Lidera la jornada de planeación del área; falta documentar los acuerdos.", [acta]],
    "Trabajo en equipo": [78, "Comparte sus materiales con los docentes del grado séptimo."],
    Comunicación: [74, "Mantiene comunicación respetuosa con las familias del grupo 7A."],
  })
  e.preliminar = { autor: "Carmen Medina", borrador: structuredClone(preliminar), enviada: { competencias: structuredClone(preliminar), el: "2026-09-12" } }
  e.autorizacionElectronica = { autoriza: true, autorizadaEl: "2026-11-28T09:12", correo: "j.ramirez@iecentral.edu.co" }
}

function datosSandra(e: EvaluacionMock) {
  const [v1, final] = valoracionesDe(e)
  escribir(e, v1, {
    "Gestión académica": [55, "La planeación de aula no se ajusta aún a los resultados de la prueba diagnóstica."],
    "Gestión administrativa": [55, "Entrega los registros de asistencia con retraso en el primer período."],
    Liderazgo: [58, "Participa en el proyecto de lectura sin asumir su coordinación."],
    "Trabajo en equipo": [59, "Colabora con el grado sexto cuando se le solicita."],
    Comunicación: [58, "La comunicación con las familias es esporádica."],
  })
  registrar(v1, "2026-10-13")
  // D.2.FIC.5a: 50 y 56 con pesos 2 y 1 dan 52,00; 55, 60 y 59 dan 58,00. Calificación 53,80; final 55.
  escribir(e, final, {
    "Gestión académica": [50, "Mejoró la retroalimentación, pero la planeación sigue sin los ajustes acordados."],
    "Gestión administrativa": [56, "Registra notas en los plazos; la asistencia sigue con retrasos."],
    Liderazgo: [55, "El proyecto de lectura del grado sexto no se coordinó como se acordó."],
    "Trabajo en equipo": [60, "Participa en las reuniones de área y comparte materiales."],
    Comunicación: [59, "Asistió al taller de comunicación con familias; falta aplicarlo."],
  })
}

/** Notificación personal con asistencia (las notificadas o más adelante). */
function notificadaEnPersona(e: EvaluacionMock) {
  const dia = e.fechas.notificada ?? e.fechas.valorada ?? `${cicloDe(e)?.anio ?? 2026}-11-25`
  e.notificaciones = [
    {
      id: nuevoIdNotificacion(),
      tipo: "PERSONAL",
      registradaEl: e.fechas.valorada ?? dia,
      fechaHora: `${dia}T09:00`,
      lugar: "Rectoría",
      asistio: true,
      fijacion: null,
      desfijacion: null,
      enviadaEl: null,
      correo: null,
      abiertaEl: null,
    },
  ]
}

function citacion(e: EvaluacionMock, fechaHora: string, asistio: boolean | null) {
  e.notificaciones = [
    { id: nuevoIdNotificacion(), tipo: "PERSONAL", registradaEl: "2026-11-25", fechaHora, lugar: "Rectoría", asistio, fijacion: null, desfijacion: null, enviadaEl: null, correo: null, abiertaEl: null },
  ]
}

/** Plan de D.2.FIC.8: tres acciones, una En curso con su avance y la última aún En concertación. */
function planEnCurso(e: EvaluacionMock) {
  const comp = (nombre: string) => competenciasDe(e).find((c) => c.nombre === nombre)!
  const accion = (nombre: string, texto: string, responsable: string, limite: string, concertacion: AccionMock["concertacion"], estado: EstadoAccionPlan): AccionMock => ({
    id: nuevoIdAccion(),
    competenciaId: comp(nombre).id,
    competencia: nombre,
    accion: texto,
    responsable,
    fechaLimite: limite,
    concertacion,
    estado,
    observaciones: null,
    creada: e.fechas.notificada ?? "2026-11-28",
    avances: [],
  })
  const taller = accion("Comunicación", "Taller de comunicación con familias.", "Martha López", "2027-08-30", "CONCERTADO", "EN_CURSO")
  taller.avances.push({
    fecha: "2026-12-03",
    estado: "EN_CURSO",
    avance: "Se programó el primer taller con las familias de grado séptimo para febrero.",
    por: { nombre: "Martha López", funcion: "EVALUADOR" },
  })
  e.plan = {
    acciones: [
      accion("Liderazgo", "Curso de liderazgo pedagógico.", e.funcionario.nombre, "2027-05-30", "CONCERTADO", "PENDIENTE"),
      taller,
      accion("Gestión académica", "Acompañamiento de clase entre pares.", "Carmen Medina", "2027-09-30", "EN_CONCERTACION", "PENDIENTE"),
    ],
    cerradoEl: null,
  }
}

const CON_NOMBRE = new Set<number>(Object.values(EVALUACION))
let valoradas = 0
let conPlan = false

completarEvaluaciones((e) => {
  e.notificaciones ??= []
  e.autorizacionElectronica ??= { autoriza: false, autorizadaEl: null, correo: `${e.funcionario.nombre.split(" ")[0].toLowerCase()}@correo.edu.co` }
  e.protocoloFirmado ??= null
  e.preliminar ??= null
  planDe(e)
  const valoraciones = valoracionesDe(e)
  if (e.estado === "EXCLUIDA" || !valoraciones.length) return

  if (e.id === EVALUACION.JUAN_RAMIREZ) return datosJuan(e)
  if (e.id === EVALUACION.SANDRA_PINEDA) return datosSandra(e)

  // Las demás: lo que ya pasó por la valoración queda registrado; En seguimiento, la Valoración I si su etapa ya pasó.
  const valorada = DESDE_VALORADA.includes(e.estado)
  valoraciones.forEach((v, k) => {
    if (valorada || (v.tipo === "VALORACION_INTERMEDIA" && v.fin < "2026-12-04")) {
      generar(e, v, k)
      registrar(v, v.tipo === "VALORACION_FINAL" ? (e.fechas.valorada ?? v.fin) : v.fin)
    }
  })
  if (DESDE_NOTIFICADA.includes(e.estado)) notificadaEnPersona(e)

  if (e.id === EVALUACION.CARMEN_MEDINA) {
    e.autorizacionElectronica = { autoriza: true, autorizadaEl: "2026-11-20T16:40", correo: "c.medina@iecentral.edu.co" }
  }
  if (e.cicloId !== CICLO_IE_CENTRAL_2026 || CON_NOMBRE.has(e.id)) return
  if (e.estado === "VALORADA") {
    valoradas++
    if (valoradas === 1) citacion(e, "2026-11-27T10:00", false)
    if (valoradas === 2) citacion(e, "2026-12-02T09:00", null)
    if (valoradas === 3) {
      e.notificaciones = [
        {
          id: nuevoIdNotificacion(),
          tipo: "EDICTO",
          registradaEl: "2026-12-02",
          fechaHora: null,
          lugar: null,
          asistio: null,
          fijacion: "2026-12-02",
          desfijacion: sumarDiasHabiles("2026-12-02", parametrosDb.dias_fijacion_edicto),
          enviadaEl: null,
          correo: null,
          abiertaEl: null,
        },
      ]
    }
  }
  if (e.estado === "NOTIFICADA" && e.tipoEvaluado === "DOCENTE" && !conPlan) {
    conPlan = true
    planEnCurso(e)
  }
})
