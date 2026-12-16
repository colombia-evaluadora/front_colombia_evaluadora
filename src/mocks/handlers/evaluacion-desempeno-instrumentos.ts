import { delay, http } from "msw"

import type { DestinatarioEncuesta, RespuestaEncuesta } from "@/features/evaluacion-desempeno/api/instrumentos"
import { evaluacionesDb, buscarEvaluacion, type EvaluacionMock } from "@/mocks/db/evaluacion-desempeno/evaluaciones"
import { competenciasDe, fichaDe, nuevoIdEvidencia } from "@/mocks/db/evaluacion-desempeno/ficha"
import { LISTAS_DESEMPENO } from "@/mocks/db/evaluacion-desempeno/listas"
import { HOY_DESEMPENO } from "@/mocks/handlers/evaluacion-desempeno"
import { cicloDe, error, funcionDe, persona, rows, sinTildes } from "@/mocks/handlers/evaluacion-desempeno-evaluaciones"

/**
 * Etapa 2 (informe §2.1): pauta de observación (D.7.OBS.1) y encuestas (D.7.ENC.1 a 5a). Cifras del prototipo. Las
 * respuestas del portal solo cuentan: no guardan quién respondió (Regla 35).
 */
const BASE = "*/api/eval-col/evaluacion-desempeno"

const CRITERIOS = [
  { id: 1, criterio: "Presenta el propósito de la clase y lo retoma al final", referencia: "Gestión académica" },
  { id: 2, criterio: "Usa estrategias adecuadas al grupo y a la actividad", referencia: "Gestión académica" },
  { id: 3, criterio: "Verifica la comprensión con preguntas y retroalimenta", referencia: "Gestión académica" },
  { id: 4, criterio: "Mantiene un clima de respeto y participación", referencia: "Comunicación" },
  { id: 5, criterio: "Aprovecha el tiempo de la clase", referencia: "Gestión administrativa" },
]
const GRUPOS = [
  { id: 71, nombre: "7A", areas: [{ id: 1, nombre: "Matemáticas" }] },
  { id: 72, nombre: "7B", areas: [{ id: 1, nombre: "Matemáticas" }, { id: 2, nombre: "Estadística" }] },
]
const AFIRMACIONES: Record<DestinatarioEncuesta, { id: number; texto: string }[]> = {
  ESTUDIANTES: [
    { id: 1, texto: "El docente explica los temas con claridad." },
    { id: 2, texto: "Las actividades y evaluaciones corresponden a lo trabajado en clase." },
    { id: 3, texto: "El docente atiende las dudas con respeto." },
    { id: 4, texto: "Las clases comienzan y terminan a tiempo." },
    { id: 5, texto: "Recibo retroalimentación oportuna de mis trabajos." },
  ],
  ACUDIENTES: [
    { id: 11, texto: "El docente informa a tiempo sobre el avance de mi acudido." },
    { id: 12, texto: "Mi acudido entiende lo que se le pide en las tareas." },
    { id: 13, texto: "El docente atiende con respeto mis inquietudes." },
  ],
}
const PORCENTAJES_PROTOTIPO: [number, number, number, number][] = [
  [58, 33, 9, 0],
  [67, 25, 8, 0],
  [75, 21, 4, 0],
  [42, 38, 17, 4],
  [38, 42, 17, 4],
]
const RESPUESTAS: RespuestaEncuesta[] = ["SIEMPRE", "CASI_SIEMPRE", "A_VECES", "NUNCA"]

interface EncuestaMock {
  id: number
  cicloId: number
  evaluacionId: number
  docente: string
  dirigidaA: DestinatarioEncuesta
  abre: string
  cierra: string
  destinatarios: number
  /** Conteo por afirmación y respuesta, sin persona. */
  conteo: Record<number, Record<RespuestaEncuesta, number>>
  respuestas: number
  respondidaPorMi: boolean
}

const pautas = new Map<number, unknown[]>()
let encuestas: EncuestaMock[] | null = null

const conteoProtototipo = (n: number) =>
  Object.fromEntries(
    AFIRMACIONES.ESTUDIANTES.map((a, i) => [
      a.id,
      Object.fromEntries(RESPUESTAS.map((r, j) => [r, Math.round((PORCENTAJES_PROTOTIPO[i][j] * n) / 100)])) as Record<RespuestaEncuesta, number>,
    ]),
  )

const docentes = () => evaluacionesDb.filter((e) => e.tipoEvaluado === "DOCENTE" && e.estado !== "EXCLUIDA" && e.estado !== "ANULADA")

/** Datos del prototipo (D.7.ENC.1): dos encuestas cerradas de un docente y una abierta de otro. */
function encuestasDb(): EncuestaMock[] {
  if (encuestas) return encuestas
  const [a, b] = docentes()
  encuestas = []
  if (a) {
    encuestas.push(
      { id: 1, cicloId: a.cicloId, evaluacionId: a.id, docente: a.funcionario.nombre, dirigidaA: "ESTUDIANTES", abre: "2026-09-14", cierra: "2026-09-30", destinatarios: 31, respuestas: 24, conteo: conteoProtototipo(24), respondidaPorMi: false },
      { id: 2, cicloId: a.cicloId, evaluacionId: a.id, docente: a.funcionario.nombre, dirigidaA: "ACUDIENTES", abre: "2026-09-14", cierra: "2026-09-30", destinatarios: 28, respuestas: 3, conteo: {}, respondidaPorMi: false },
    )
  }
  if (b) {
    encuestas.push({ id: 3, cicloId: b.cicloId, evaluacionId: b.id, docente: b.funcionario.nombre, dirigidaA: "ESTUDIANTES", abre: "2026-11-21", cierra: "2026-12-28", destinatarios: 30, respuestas: 12, conteo: conteoProtototipo(12), respondidaPorMi: false })
  }
  return encuestas
}

const estado = (e: EncuestaMock) => (HOY_DESEMPENO <= e.cierra ? "ABIERTO" : "CERRADO")
const filaEncuesta = (e: EncuestaMock, total: number) => ({
  id: e.id,
  encuesta: "Encuesta sobre la enseñanza",
  dirigida_a: e.dirigidaA,
  fk_evaluacion: e.evaluacionId,
  docente: e.docente,
  abre: e.abre,
  cierra: e.cierra,
  respuestas: e.respuestas,
  destinatarios: e.destinatarios,
  menos_de_cinco: e.respuestas < 5,
  estado: estado(e),
  total_count: total,
})

function resultado(ev: EvaluacionMock, dirigidaA: DestinatarioEncuesta) {
  const e = encuestasDb()
    .filter((x) => x.evaluacionId === ev.id && x.dirigidaA === dirigidaA)
    .sort((x, y) => y.abre.localeCompare(x.abre))[0]
  if (!e) return { dirigida_a: dirigidaA, aplicada: false, reservado: false, respuestas: null, destinatarios: null, cierra: null, afirmaciones: [] }
  if (e.respuestas < 5) return { dirigida_a: dirigidaA, aplicada: true, reservado: true, respuestas: null, destinatarios: null, cierra: e.cierra, afirmaciones: [] }
  return {
    dirigida_a: dirigidaA,
    aplicada: true,
    reservado: false,
    respuestas: e.respuestas,
    destinatarios: e.destinatarios,
    cierra: e.cierra,
    afirmaciones: AFIRMACIONES[dirigidaA].map((a) => ({
      id: a.id,
      afirmacion: a.texto,
      porcentajes: Object.fromEntries(RESPUESTAS.map((r) => [r, Math.round(((e.conteo[a.id]?.[r] ?? 0) * 100) / e.respuestas)])),
    })),
  }
}

export const evaluacionDesempenoInstrumentosHandlers = [
  // --- Pauta ----------------------------------------------------------------------------------------------------
  http.get(`${BASE}/evaluaciones/:id/pauta`, async ({ params }) => {
    await delay(200)
    const e = buscarEvaluacion(Number(params.id))
    if (!e) return error("La evaluación no existe.", 404)
    const f = funcionDe(e)
    if (f !== "EVALUADOR" && f !== "APOYO") return error("La pauta de observación la diligencian el evaluador y el apoyo del evaluador.", 403)
    return rows([
      {
        evaluado: e.funcionario.nombre,
        observador: `${persona()} · ${f === "APOYO" ? "Apoyo del evaluador" : "Evaluador"}`,
        fecha_desde: `${cicloDe(e).anio}-01-20`,
        fecha_hasta: HOY_DESEMPENO,
        grupos: GRUPOS,
        criterios: CRITERIOS,
      },
    ])
  }),

  http.post(`${BASE}/evaluaciones/:id/pauta`, async ({ params, request }) => {
    await delay(300)
    const e = buscarEvaluacion(Number(params.id))
    if (!e) return error("La evaluación no existe.", 404)
    if (e.estado !== "EN_SEGUIMIENTO") return error("La pauta se registra con la evaluación En seguimiento.")
    const f = funcionDe(e)
    if (f !== "EVALUADOR" && f !== "APOYO") return error("La pauta de observación la diligencian el evaluador y el apoyo del evaluador.", 403)
    const b = (await request.json()) as { FECHA?: string; FK_GRUPO?: number; FK_AREA?: number; RESULTADOS?: { CRITERIO: number; RESULTADO: string; COMENTARIO?: string }[]; OBSERVACIONES?: string }
    if (!b.FECHA || b.FECHA > HOY_DESEMPENO) return error("La fecha de la observación va dentro del año escolar evaluado y no puede ser futura.")
    const grupo = GRUPOS.find((g) => g.id === Number(b.FK_GRUPO))
    const area = grupo?.areas.find((a) => a.id === Number(b.FK_AREA))
    if (!grupo || !area) return error("Elija un grupo y un área que el evaluado dicte.")
    const validos = new Set(LISTAS_DESEMPENO.ED_RESULTADO_PAUTA.map(([v]) => v))
    const res = b.RESULTADOS ?? []
    if (CRITERIOS.some((c) => !res.some((r) => r.CRITERIO === c.id && validos.has(r.RESULTADO))))
      return error("Elija el resultado de cada criterio; los comentarios admiten hasta 300 caracteres.")
    const id = nuevoIdEvidencia()
    fichaDe(e).evidencias.push({
      id,
      fecha: b.FECHA,
      tipo: "OBSERVACION_CLASE",
      competencias: competenciasDe(e).slice(0, 1).map((c) => ({ id: c.id, nombre: c.nombre })),
      descripcion: `Pauta de observación de clase · ${grupo.nombre} · ${area.nombre}`,
      aportadaPor: { nombre: persona(), funcion: f },
      archivos: [],
      aportadaEl: HOY_DESEMPENO,
      retirada: null,
    })
    const lista = pautas.get(e.id) ?? []
    lista.unshift({
      id,
      fk_evidencia: id,
      fecha: b.FECHA,
      grupo: grupo.nombre,
      area: area.nombre,
      observador: `${persona()} · ${f === "APOYO" ? "Apoyo del evaluador" : "Evaluador"}`,
      observaciones: b.OBSERVACIONES?.trim() || null,
      resultados: res.map((r) => ({ criterio: CRITERIOS.find((c) => c.id === r.CRITERIO)?.criterio, resultado: r.RESULTADO, comentario: r.COMENTARIO?.trim() || null })),
    })
    pautas.set(e.id, lista)
    return rows([{ id }], { status: 201 })
  }),

  http.get(`${BASE}/evaluaciones/:id/pautas`, async ({ params }) => {
    await delay(150)
    return rows(pautas.get(Number(params.id)) ?? [])
  }),

  // --- Resultados -----------------------------------------------------------------------------------------------
  http.get(`${BASE}/evaluaciones/:id/encuestas`, async ({ params }) => {
    await delay(200)
    const e = buscarEvaluacion(Number(params.id))
    if (!e) return error("La evaluación no existe.", 404)
    if (funcionDe(e) !== "EVALUADOR") return error("Los resultados de las encuestas los ve el evaluador; el evaluado, desde que está Notificada.", 403)
    return rows([resultado(e, "ESTUDIANTES"), resultado(e, "ACUDIENTES")])
  }),

  // --- Encuestas del ciclo --------------------------------------------------------------------------------------
  http.post(`${BASE}/ciclos/:id/encuestas/query`, async ({ params, request }) => {
    await delay(200)
    const b = (await request.json()) as { BUSCAR?: string; ESTADO?: string; PAGE_INDEX?: number; PAGE_SIZE?: number }
    const buscar = sinTildes(b.BUSCAR ?? "")
    const todas = encuestasDb()
      .filter((e) => e.cicloId === Number(params.id))
      .filter((e) => !buscar || sinTildes(e.docente).includes(buscar))
      .filter((e) => !b.ESTADO || estado(e) === b.ESTADO)
    const size = b.PAGE_SIZE || 10
    const page = b.PAGE_INDEX ?? 0
    return rows(todas.slice(page * size, page * size + size).map((e) => filaEncuesta(e, todas.length)))
  }),

  http.get(`${BASE}/ciclos/:id/encuestas/opciones`, async ({ params }) => {
    await delay(150)
    return rows([
      {
        encuestas: [{ id: 1, nombre: "Encuesta sobre la enseñanza · Protocolo CNSC v1" }],
        docentes: docentes()
          .filter((e) => e.cicloId === Number(params.id))
          .map((e, i) => ({ id: e.id, nombre: e.funcionario.nombre, estudiantes: 30 + (i % 3), acudientes: 26 + (i % 4) })),
      },
    ])
  }),

  http.post(`${BASE}/ciclos/:id/encuestas`, async ({ params, request }) => {
    await delay(300)
    const b = (await request.json()) as { FK_ENCUESTA?: number; DIRIGIDA_A?: DestinatarioEncuesta; EVALUACIONES?: number[]; ABRE?: string; CIERRA?: string }
    if (!b.FK_ENCUESTA) return error("Elija una encuesta del protocolo del ciclo.")
    if (b.DIRIGIDA_A !== "ESTUDIANTES" && b.DIRIGIDA_A !== "ACUDIENTES") return error("Elija a quién va dirigida la encuesta.")
    if (!b.EVALUACIONES?.length) return error("Elija uno o más docentes evaluados.")
    if (!b.ABRE || b.ABRE < HOY_DESEMPENO) return error("La apertura va desde hoy y dentro del año escolar del ciclo.")
    if (!b.CIERRA || b.CIERRA <= b.ABRE) return error("El cierre es posterior a la apertura y dentro del año escolar del ciclo.")
    const db = encuestasDb()
    const ids: { id: number }[] = []
    for (const evId of b.EVALUACIONES) {
      const ev = buscarEvaluacion(evId)
      if (!ev) return error("Los docentes evaluados son participantes del ciclo con tipo Docente.")
      if (db.some((x) => x.evaluacionId === evId && x.dirigidaA === b.DIRIGIDA_A)) return error(`La encuesta ya se aplicó a ${ev.funcionario.nombre}.`)
      const id = Math.max(0, ...db.map((x) => x.id)) + 1
      db.push({ id, cicloId: Number(params.id), evaluacionId: evId, docente: ev.funcionario.nombre, dirigidaA: b.DIRIGIDA_A, abre: b.ABRE, cierra: b.CIERRA, destinatarios: 30, respuestas: 0, conteo: {}, respondidaPorMi: false })
      ids.push({ id })
    }
    return rows(ids, { status: 201 })
  }),

  // --- Portal ---------------------------------------------------------------------------------------------------
  http.get("*/api/eval-col/portal/encuestas", async () => {
    await delay(200)
    return rows(
      encuestasDb()
        .filter((e) => e.abre <= HOY_DESEMPENO)
        .map((e) => ({
          id: e.id,
          fk_estudiante: 1,
          titulo: "Encuesta sobre la enseñanza — Matemáticas",
          docente: e.docente,
          estudiante: e.dirigidaA === "ACUDIENTES" ? "Sofía Ramírez" : null,
          abre: e.abre,
          cierra: e.cierra,
          respondida: e.respondidaPorMi,
          puede_responder: !e.respondidaPorMi && HOY_DESEMPENO <= e.cierra,
        })),
    )
  }),

  http.get("*/api/eval-col/portal/encuestas/:id/afirmaciones", async ({ params }) => {
    await delay(150)
    const e = encuestasDb().find((x) => x.id === Number(params.id))
    if (!e) return error("La encuesta no existe.", 404)
    return rows(AFIRMACIONES[e.dirigidaA])
  }),

  http.post("*/api/eval-col/portal/encuestas/:id/respuesta", async ({ params, request }) => {
    await delay(300)
    const e = encuestasDb().find((x) => x.id === Number(params.id))
    if (!e) return error("La encuesta no existe.", 404)
    if (e.respondidaPorMi) return error("Ya respondió esta encuesta.")
    if (HOY_DESEMPENO < e.abre || HOY_DESEMPENO > e.cierra) return error("La encuesta no está abierta.")
    const b = (await request.json()) as { RESPUESTAS?: { AFIRMACION: number; RESPUESTA: RespuestaEncuesta }[] }
    const res = b.RESPUESTAS ?? []
    if (AFIRMACIONES[e.dirigidaA].some((a) => !res.some((r) => r.AFIRMACION === a.id && RESPUESTAS.includes(r.RESPUESTA))))
      return error("Responda cada afirmación.")
    for (const r of res) {
      e.conteo[r.AFIRMACION] ??= { SIEMPRE: 0, CASI_SIEMPRE: 0, A_VECES: 0, NUNCA: 0 }
      e.conteo[r.AFIRMACION][r.RESPUESTA] += 1
    }
    e.respuestas += 1
    e.respondidaPorMi = true
    return rows([{ id: e.id }])
  }),
]

/** Para las pruebas: vuelve a los datos del prototipo. */
export function reiniciarInstrumentos() {
  encuestas = null
  pautas.clear()
}
