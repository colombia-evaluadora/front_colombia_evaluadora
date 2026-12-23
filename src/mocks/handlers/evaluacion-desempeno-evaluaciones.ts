import { delay, http, HttpResponse } from "msw"

import type {
  CompetenciaEvaluacionRow,
  CompromisoRow,
  EvaluacionRow,
  EvaluadorCandidatoRow,
  EvidenciaRow,
  FichaEvaluacionRow,
  PermisosEvaluacionRow,
  PermisosFichaRow,
  SeguimientoRow,
} from "@/features/evaluacion-desempeno/api/rows"
import type { EstadoEvaluacion, FuncionEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import {
  ACUERDOS_MAX,
  COMPROMISO_MAX,
  COMPROMISO_MIN,
  DESCRIPCION_EVIDENCIA_MAX,
  DESCRIPCION_EVIDENCIA_MIN,
  etapaActual,
  EVIDENCIA_ESPERADA_MAX,
  EVIDENCIA_ESPERADA_MIN,
  MAX_ARCHIVOS_EVIDENCIA,
  OBSERVACIONES_APOYO_MAX,
  OBSERVACIONES_APOYO_MIN,
  OBSERVACIONES_DECISION_MAX,
  OBSERVACIONES_DECISION_MIN,
  OBSERVACIONES_EVALUADO_MAX,
  OBSERVACIONES_EVALUADOR_MAX,
  OBSERVACIONES_EVALUADOR_MIN,
  pendientesEvaluacion,
  pestanasFicha,
  problemaArchivoEvidencia,
} from "@/features/evaluacion-desempeno/lib/ficha"
import { MOTIVO_MAX, MOTIVO_MIN } from "@/features/evaluacion-desempeno/lib/participantes"
import { ciclosDb, establecimiento, superioresDb, USUARIOS_TERRITORIALES, type CicloMock } from "@/mocks/db/evaluacion-desempeno/ciclos"
import { buscarEvaluacion, evaluacionesDb, funcionariosDb, type EvaluacionMock } from "@/mocks/db/evaluacion-desempeno/evaluaciones"
import {
  competenciasDe,
  fichaDe,
  nuevoIdCompromiso,
  nuevoIdEvidencia,
  type CompromisoMock,
  type EvidenciaMock,
  type SeguimientoMock,
} from "@/mocks/db/evaluacion-desempeno/ficha"
import { funcionActiva } from "@/mocks/db/evaluacion-desempeno/funciones"
import { LISTAS_DESEMPENO } from "@/mocks/db/evaluacion-desempeno/listas"
import { noPdfNiImagen, soportesDe } from "@/mocks/db/evaluacion-desempeno/soportes"
import { HOY_DESEMPENO } from "@/mocks/handlers/evaluacion-desempeno"

/**
 * Evaluaciones y ficha de Evaluación del Desempeño (D.2; contrato §4.1 a §4.5). Lo que cada persona ve sale de su
 * FUNCIÓN en cada evaluación (evaluador, apoyo, superior jerárquico o evaluado; Regla 10), resuelta aquí con la
 * persona elegida en «Ver como». Ninguna respuesta lleva calificaciones, puntajes ni nivel (Regla 3), salvo el nivel
 * del ciclo anterior en el plan de D.2.FIC.1a, que solo reciben el evaluador y el evaluado.
 */
const BASE = "*/api/eval-col/evaluacion-desempeno"
export const rows = <T>(data: T[], init?: ResponseInit) => HttpResponse.json({ rows: data }, init)
export const error = (message: string, status = 400) => HttpResponse.json({ message }, { status })
export const SN = (v: boolean) => (v ? ("S" as const) : ("N" as const))
export const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

// --- Quién consulta y con qué función -------------------------------------------------------------------------

export const persona = () => funcionActiva().persona
const contexto = () => funcionActiva().contexto
/** Administrador territorial: ve las evaluaciones de su alcance, sin ficha (D.2.LIS.5), reasigna y anula En firme. */
export const esAdmTerritorial = () => contexto().nivel === "TERRITORIAL" && contexto().puede_gestionar_ciclos === "S"

const DESDE_NOTIFICADA: EstadoEvaluacion[] = ["NOTIFICADA", "EN_RECURSO", "EN_FIRME"]
const EN_CURSO: EstadoEvaluacion[] = ["EN_SEGUIMIENTO", "VALORADA", "NOTIFICADA", "EN_RECURSO"]

export const cicloDe = (e: EvaluacionMock) => ciclosDb.find((c) => c.id === e.cicloId) as CicloMock
export const etapasDe = (e: EvaluacionMock) => cicloDe(e)?.cronograma.etapas ?? []
const etapa = (e: EvaluacionMock, id: number) => etapasDe(e).find((x) => x.id === id)

/** Superior jerárquico designado para el caso (D.1.REC.7): del ciclo de rectores o de los establecimientos. */
export function superiorDe(e: EvaluacionMock): string | null {
  const c = cicloDe(e)
  const d =
    c?.tipo === "RECTORES"
      ? superioresDb.find((s) => s.aplicaA === "CICLO_RECTORES" && s.cicloId === c.id)
      : superioresDb.find((s) => s.aplicaA === "ESTABLECIMIENTOS" && s.establecimientos.includes(e.establecimientoId))
  return USUARIOS_TERRITORIALES.find((u) => u.id === d?.usuarioId)?.nombre ?? null
}

/**
 * Función de quien consulta en la evaluación. El superior jerárquico entra desde que está Notificada (resuelve la
 * apelación y anula después de notificar). El evaluado no aparece en el listado: es Mi evaluación (fase 4).
 */
export function funcionDe(e: EvaluacionMock): FuncionEvaluacion | null {
  const yo = persona()
  if (e.evaluador?.nombre === yo) return "EVALUADOR"
  if (e.apoyos.some((a) => a.nombre === yo)) return "APOYO"
  if (DESDE_NOTIFICADA.includes(e.estado) && superiorDe(e) === yo) return "SUPERIOR"
  if (e.funcionario.nombre === yo) return "EVALUADO"
  return null
}

// --- Cálculos sin calificaciones ------------------------------------------------------------------------------

const iniciada = (e: EvaluacionMock, s: SeguimientoMock) => (etapa(e, s.etapaId)?.inicio ?? "9999") <= HOY_DESEMPENO

function resumenEtapas(e: EvaluacionMock) {
  const { compromisos, seguimientos } = fichaDe(e)
  const actual = etapaActual(e.estado, etapasDe(e), seguimientos, HOY_DESEMPENO)
  const pendientes = pendientesEvaluacion({ estado: e.estado, etapas: etapasDe(e), seguimientos, compromisos, hoy: HOY_DESEMPENO })
  return { actual, pendientes }
}

/** Acciones de la fila (D.2.LIS.3 y 5). Las que no aplican llegan en "N": el front las deshabilita. */
function permisosFila(e: EvaluacionMock, f: FuncionEvaluacion | null): PermisosEvaluacionRow {
  const { seguimientos } = fichaDe(e)
  const enSeguimiento = e.estado === "EN_SEGUIMIENTO"
  const seguimientoPendiente = seguimientos.some((s) => iniciada(e, s) && !s.registrado)
  const apoyoPendiente = seguimientos.some((s) => iniciada(e, s) && !s.observacionesApoyo)
  return {
    abrir_ficha: SN(f === "EVALUADOR" || f === "APOYO" || f === "SUPERIOR"),
    registrar_seguimiento: SN(enSeguimiento && ((f === "EVALUADOR" && seguimientoPendiente) || (f === "APOYO" && apoyoPendiente))),
    aportar_evidencia: SN(enSeguimiento && (f === "EVALUADOR" || f === "APOYO")),
    // Bloqueado con una solicitud sobre el evaluador sin decidir (contrato §4.6).
    registrar_valoracion: SN(f === "EVALUADOR" && enSeguimiento && !e.conSolicitud),
    notificar: SN(f === "EVALUADOR" && e.estado === "VALORADA" && !e.conSolicitud),
    resolver_recurso: SN(e.estado === "EN_RECURSO" && (f === "EVALUADOR" || f === "SUPERIOR")),
    anular: SN(
      (f === "EVALUADOR" && (e.estado === "EN_SEGUIMIENTO" || e.estado === "VALORADA")) ||
        (f === "SUPERIOR" && (e.estado === "NOTIFICADA" || e.estado === "EN_RECURSO")),
    ),
    reasignar_evaluador: SN(esAdmTerritorial() && EN_CURSO.includes(e.estado)),
    anular_autoridad: SN(esAdmTerritorial() && e.estado === "EN_FIRME"),
  }
}

function filaEvaluacion(e: EvaluacionMock): EvaluacionRow {
  const f = funcionDe(e)
  const { actual, pendientes } = resumenEtapas(e)
  return {
    id: e.id,
    funcionario: { nombre: e.funcionario.nombre, tipo_documento: e.funcionario.tipoDocumento, documento: e.funcionario.documento },
    tipo_evaluado: e.tipoEvaluado,
    fk_ciclo: e.cicloId,
    ciclo: cicloDe(e).anio,
    establecimiento: establecimiento(e.establecimientoId)?.nombre ?? "",
    estado: e.estado,
    etapa_actual: actual?.nombre ?? null,
    limite: actual?.fin ?? null,
    pendientes: pendientes.cantidad,
    con_solicitud: SN(e.conSolicitud),
    en_firme_desde: e.estado === "EN_FIRME" ? e.fechas.enFirme : null,
    funcion: f === "EVALUADO" ? null : f,
    puede: permisosFila(e, f),
  }
}

function permisosFicha(e: EvaluacionMock, f: FuncionEvaluacion, conCompromisos: boolean): PermisosFichaRow {
  const fila = permisosFila(e, f)
  const enSeguimiento = e.estado === "EN_SEGUIMIENTO"
  return {
    proponer_compromiso: SN(enSeguimiento && conCompromisos && (f === "EVALUADOR" || f === "EVALUADO")),
    aportar_evidencia: SN(enSeguimiento && (f === "EVALUADOR" || f === "APOYO" || f === "EVALUADO")),
    registrar_seguimiento: SN(f === "EVALUADOR" && fila.registrar_seguimiento === "S"),
    observar_seguimiento: SN(f === "APOYO" && fila.registrar_seguimiento === "S"),
    registrar_valoracion: fila.registrar_valoracion,
    notificar: fila.notificar,
    anular: fila.anular,
    // Con calificaciones (Regla 3): el evaluador desde que registra la final; el evaluado desde Notificada.
    descargar_protocolo: SN((f === "EVALUADOR" && (e.estado === "VALORADA" || DESDE_NOTIFICADA.includes(e.estado))) || (f === "EVALUADO" && DESDE_NOTIFICADA.includes(e.estado))),
  }
}

function rangoCiclo(c: CicloMock) {
  const ultimo = c.cronograma.etapas.reduce((max, x) => (x.fin > max ? x.fin : max), `${c.anio}-12-31`)
  return { desde: `${c.anio}-01-01`, hasta: `${ultimo.slice(0, 4)}-12-31` }
}

export function fichaEvaluacion(e: EvaluacionMock, f: FuncionEvaluacion): FichaEvaluacionRow {
  const c = cicloDe(e)
  const conCompromisos = c.cronograma.etapas.some((x) => x.tipo === "PLANEACION")
  const { actual, pendientes } = resumenEtapas(e)
  // El nivel del ciclo anterior es un resultado: solo para el evaluador y el evaluado (Regla 3).
  const plan = f === "EVALUADOR" || f === "EVALUADO" ? (e.planAnterior ?? null) : null
  return {
    id: e.id,
    fk_ciclo: c.id,
    ciclo: c.anio,
    establecimiento: establecimiento(e.establecimientoId)?.nombre ?? "",
    estado: e.estado,
    funcion: f,
    persona: persona(),
    evaluado: {
      nombre: e.funcionario.nombre,
      tipo_documento: e.funcionario.tipoDocumento,
      documento: e.funcionario.documento,
      tipo_evaluado: e.tipoEvaluado,
    },
    evaluador: e.evaluador ? { nombre: e.evaluador.nombre, cargo: e.evaluador.cargo } : null,
    apoyos: e.apoyos.map((a) => ({ nombre: a.nombre, cargo: a.cargo })),
    etapa_actual: actual ? { nombre: actual.nombre, hasta: actual.fin } : null,
    pendientes,
    con_solicitud: SN(e.conSolicitud),
    plan_anterior: plan
      ? {
          ciclo: plan.ciclo,
          nivel: plan.nivel,
          estado_plan: plan.estadoPlan,
          acciones: plan.acciones.map((a) => ({ competencia: a.competencia, accion: a.accion, fecha_limite: a.fechaLimite, estado: a.estado })),
        }
      : null,
    rango_ciclo: rangoCiclo(c),
    hoy: HOY_DESEMPENO,
    pestanas: pestanasFicha({ funcion: f, estado: e.estado, conCompromisos, esRector: e.tipoEvaluado === "RECTOR" }),
    puede: permisosFicha(e, f, conCompromisos),
  }
}

const filaCompromiso = (e: EvaluacionMock, c: CompromisoMock, f: FuncionEvaluacion): CompromisoRow => ({
  id: c.id,
  fk_competencia: c.competenciaId,
  competencia: c.competencia,
  compromiso: c.compromiso,
  evidencia_esperada: c.evidenciaEsperada,
  fecha_revision: c.fechaRevision,
  propuesto_por: c.propuestoPor,
  estado: c.estado,
  observaciones: c.observaciones,
  // Decide la parte que no lo propuso, mientras está En concertación (D.2.FIC.11 y 11a).
  puede_decidir: SN(
    e.estado === "EN_SEGUIMIENTO" &&
      c.estado === "EN_CONCERTACION" &&
      ((f === "EVALUADOR" && c.propuestoPor.funcion === "EVALUADO") || (f === "EVALUADO" && c.propuestoPor.funcion === "EVALUADOR")),
  ),
})

const filaEvidencia = (e: EvaluacionMock, x: EvidenciaMock): EvidenciaRow => ({
  id: x.id,
  fecha: x.fecha,
  tipo: x.tipo,
  competencias: x.competencias,
  descripcion: x.descripcion,
  aportada_por: x.aportadaPor,
  archivos: x.archivos.map((nombre) => ({ id: null, nombre })),
  // Solo lo propio y antes de la valoración (D.2.FIC.13).
  puede_retirar: SN(e.estado === "EN_SEGUIMIENTO" && x.aportadaPor.nombre === persona()),
})

function filaSeguimiento(e: EvaluacionMock, s: SeguimientoMock, f: FuncionEvaluacion): SeguimientoRow {
  const x = etapa(e, s.etapaId)!
  const enSeguimiento = e.estado === "EN_SEGUIMIENTO"
  const empezo = x.inicio <= HOY_DESEMPENO
  return {
    id: s.id,
    fk_etapa: s.etapaId,
    etapa: x.nombre,
    inicio: x.inicio,
    hasta: x.fin,
    registrado: SN(s.registrado),
    fecha: s.fecha,
    observaciones_evaluador: s.observacionesEvaluador,
    acuerdos: s.acuerdos,
    observaciones_apoyo: s.observacionesApoyo,
    fecha_apoyo: s.fechaApoyo,
    observaciones_evaluado: s.observacionesEvaluado,
    observaciones_evaluado_hasta: x.fin,
    puede_registrar: SN(f === "EVALUADOR" && enSeguimiento && empezo && !s.registrado),
    puede_observar_apoyo: SN(f === "APOYO" && enSeguimiento && empezo && !s.observacionesApoyo),
    puede_observar_evaluado: SN(f === "EVALUADO" && s.registrado && !s.observacionesEvaluado && HOY_DESEMPENO <= x.fin),
  }
}

// --- Validaciones ---------------------------------------------------------------------------------------------

export function largo(texto: unknown, etiquetaCampo: string, min: number, max: number, obligatorio = true) {
  const t = String(texto ?? "").trim()
  if (!t) return obligatorio ? `${etiquetaCampo} es obligatorio.` : null
  if (t.length < min) return `${etiquetaCampo} debe tener al menos ${min} caracteres.`
  if (t.length > max) return `${etiquetaCampo} admite hasta ${max} caracteres.`
  return null
}

export const archivosDe = (form: FormData, campo: string) => form.getAll(campo).filter((x): x is File => typeof x !== "string")

/** La evaluación con la función de quien consulta, o la respuesta de error. */
export function conFuncion(id: unknown): { e: EvaluacionMock; f: FuncionEvaluacion } | { respuesta: Response } {
  const e = buscarEvaluacion(Number(id))
  if (!e) return { respuesta: error("Evaluación no encontrada.", 404) }
  const f = funcionDe(e)
  if (!f) {
    return {
      respuesta: esAdmTerritorial()
        ? error("La entidad territorial no abre la ficha: la ven el evaluador, el apoyo, el superior y el evaluado.", 403)
        : error("Evaluación no encontrada.", 404),
    }
  }
  return { e, f }
}

const compromisoPorId = (id: number) => {
  for (const e of evaluacionesDb) {
    const c = e.compromisos?.find((x) => x.id === id)
    if (c) return { e, c }
  }
  return null
}

const evidenciaPorId = (id: number) => {
  for (const e of evaluacionesDb) {
    const x = e.evidencias?.find((v) => v.id === id)
    if (x) return { e, x }
  }
  return null
}

const seguimientoPorId = (id: number) => {
  for (const e of evaluacionesDb) {
    const s = e.seguimientos?.find((v) => v.id === id)
    if (s) return { e, s }
  }
  return null
}

export function paginar<T>(lista: T[], b: { PAGE_INDEX?: number; PAGE_SIZE?: number }) {
  const tam = b.PAGE_SIZE || 50
  const desde = (b.PAGE_INDEX ?? 0) * tam
  return lista.slice(desde, desde + tam).map((x) => ({ ...x, total_count: lista.length }))
}

/** Las evaluaciones que ve quien consulta en el listado (contrato §4.1). */
function alcance(): EvaluacionMock[] {
  if (esAdmTerritorial()) return evaluacionesDb
  return evaluacionesDb.filter((e) => {
    const f = funcionDe(e)
    return f === "EVALUADOR" || f === "APOYO" || f === "SUPERIOR"
  })
}

/** Quien puede reemplazar al evaluador: un directivo del establecimiento o, en el ciclo de rectores, un territorial. */
export function candidatosEvaluador(e: EvaluacionMock): EvaluadorCandidatoRow[] {
  if (cicloDe(e).tipo === "RECTORES") {
    const superior = superiorDe(e)
    return USUARIOS_TERRITORIALES.filter((u) => u.id !== e.evaluador?.id && u.nombre !== superior).map((u) => ({ id: u.id, nombre: u.nombre, cargo: u.rol }))
  }
  const rector = establecimiento(e.establecimientoId)?.rector
  const apartados = (e.solicitudes ?? []).filter((s) => s.decision?.decision === "ACEPTADA").map((s) => s.evaluador)
  return [
    ...(rector ? [{ id: rector.usuarioId, nombre: rector.nombre, cargo: "Rector" }] : []),
    ...funcionariosDb
      .filter((f) => f.establecimientoId === e.establecimientoId && f.tipo === "COORDINADOR" && f.id !== e.funcionario.id)
      .map((f) => ({ id: f.id, nombre: f.nombre, cargo: f.cargo })),
  ].filter((c) => c.nombre !== e.evaluador?.nombre && !apartados.includes(c.nombre))
}

/** Contrato: docs/evaluacion-desempeno/contrato-back.md, §4.1 a §4.5. */
export const evaluacionDesempenoEvaluacionesHandlers = [
  // --- Listado (D.2.LIS) ------------------------------------------------------------------------------------
  http.post(`${BASE}/evaluaciones/query`, async ({ request }) => {
    await delay(200)
    const b = (await request.json()) as {
      BUSCAR?: string
      CICLO?: number[]
      ESTADO?: string[]
      TIPO_EVALUADO?: string[]
      CON_PENDIENTES?: "S" | "N" | null
      PAGE_INDEX?: number
      PAGE_SIZE?: number
    }
    const t = sinTildes((b.BUSCAR ?? "").trim())
    const digitos = t.replace(/\D/g, "")
    const lista = alcance()
      // Las anuladas dejan de mostrarse como resultado (D.2.LIS.4): solo con el filtro Estado: Anulada.
      .filter((e) => (b.ESTADO?.length ? b.ESTADO.includes(e.estado) : e.estado !== "ANULADA"))
      .filter((e) => !t || sinTildes(e.funcionario.nombre).includes(t) || (digitos !== "" && e.funcionario.documento.includes(digitos)))
      .filter((e) => !b.CICLO?.length || b.CICLO.includes(cicloDe(e).anio))
      .filter((e) => !b.TIPO_EVALUADO?.length || b.TIPO_EVALUADO.includes(e.tipoEvaluado))
      .map(filaEvaluacion)
      .filter((r) => b.CON_PENDIENTES == null || (b.CON_PENDIENTES === "S") === r.pendientes > 0)
      .sort((x, y) => y.ciclo - x.ciclo || x.id - y.id)
    return rows(paginar(lista, b))
  }),

  http.post(`${BASE}/evaluaciones/recordar-compromisos`, async ({ request }) => {
    await delay(250)
    const b = (await request.json()) as { EVALUACIONES?: number[] }
    const mias = evaluacionesDb.filter((e) => funcionDe(e) === "EVALUADOR" && e.estado === "EN_SEGUIMIENTO")
    if (!mias.length) return error("Solo el evaluador recuerda los compromisos.", 403)
    const objetivo = b.EVALUACIONES?.length ? mias.filter((e) => b.EVALUACIONES!.includes(e.id)) : mias
    // A quienes tienen compromisos por concertar o aún no tienen ninguno (sin calificaciones en el aviso).
    const avisados = objetivo.filter((e) => {
      const { compromisos } = fichaDe(e)
      return !compromisos.length || compromisos.some((c) => c.estado === "EN_CONCERTACION")
    }).length
    return rows([{ avisados }])
  }),

  // --- Ficha (D.2.FIC.1) ------------------------------------------------------------------------------------
  http.get(`${BASE}/evaluaciones/:id`, async ({ params }) => {
    await delay(150)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    if (r.e.estado === "ANULADA") return error("La evaluación está anulada.", 404)
    return rows([fichaEvaluacion(r.e, r.f)])
  }),

  http.get(`${BASE}/evaluaciones/:id/competencias`, async ({ params }) => {
    await delay(100)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    return rows<CompetenciaEvaluacionRow>(competenciasDe(r.e).map((c) => ({ id: c.id, nombre: c.nombre, tipo: c.tipo, area_gestion: c.area_gestion })))
  }),

  http.get(`${BASE}/evaluaciones/:id/evaluadores-candidatos`, async ({ params }) => {
    await delay(100)
    if (!esAdmTerritorial()) return error("Solo la entidad territorial reasigna al evaluador.", 403)
    const e = buscarEvaluacion(Number(params.id))
    if (!e) return error("Evaluación no encontrada.", 404)
    return rows(candidatosEvaluador(e))
  }),

  // --- Anular y reasignar (D.2.LIS.4 y 6, D.2.FIC.9) --------------------------------------------------------
  http.put(`${BASE}/evaluaciones/:id/anular`, async ({ params, request }) => {
    await delay(250)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    if (permisosFila(e, f).anular !== "S") {
      return error(
        f === "SUPERIOR"
          ? "El superior jerárquico anula después de la notificación y antes de que quede En firme."
          : "El evaluador anula antes de notificar.",
        409,
      )
    }
    const b = (await request.json()) as { MOTIVO?: string }
    const malo = largo(b.MOTIVO, "El motivo", MOTIVO_MIN, MOTIVO_MAX)
    if (malo) return error(malo)
    e.anulacion = { fecha: HOY_DESEMPENO, motivo: b.MOTIVO!.trim(), por: persona(), soportes: [], autoridad: false, estadoAnterior: e.estado }
    e.estado = "ANULADA"
    return rows([{ id: e.id }])
  }),

  // Soporte de la decisión: de 1 a 3 ids subidos antes con POST /soporte, PDF e imágenes (D.2.LIS.6).
  http.put(`${BASE}/evaluaciones/:id/anular-autoridad`, async ({ params, request }) => {
    await delay(300)
    if (!esAdmTerritorial()) return error("Solo el Administrador territorial anula por decisión de autoridad.", 403)
    const e = buscarEvaluacion(Number(params.id))
    if (!e) return error("Evaluación no encontrada.", 404)
    if (e.estado !== "EN_FIRME") return error("Solo se anula por decisión de autoridad una evaluación En firme.", 409)
    const b = (await request.json()) as { MOTIVO?: string; SOPORTES?: unknown }
    const motivo = String(b.MOTIVO ?? "")
    const soportes = soportesDe(b.SOPORTES, 1, 3, "Adjunte el soporte de la decisión.")
    const malo = largo(motivo, "El motivo", MOTIVO_MIN, MOTIVO_MAX) ?? ("error" in soportes ? soportes.error : noPdfNiImagen(soportes.archivos))
    if (malo || "error" in soportes) return error(malo ?? "Adjunte el soporte de la decisión.")
    e.anulacion = {
      fecha: HOY_DESEMPENO,
      motivo: motivo.trim(),
      por: persona(),
      soportes: soportes.archivos.map((a) => a.nombre),
      autoridad: true,
      estadoAnterior: e.estado,
    }
    e.estado = "ANULADA"
    return rows([{ id: e.id }])
  }),

  http.put(`${BASE}/evaluaciones/:id/reasignar`, async ({ params, request }) => {
    await delay(250)
    if (!esAdmTerritorial()) return error("Solo la entidad territorial reasigna al evaluador.", 403)
    const e = buscarEvaluacion(Number(params.id))
    if (!e) return error("Evaluación no encontrada.", 404)
    if (!EN_CURSO.includes(e.estado)) return error("Solo se reasigna el evaluador de una evaluación en curso.", 409)
    const b = (await request.json()) as { FK_EVALUADOR?: number; MOTIVO?: string }
    const nuevo = candidatosEvaluador(e).find((c) => c.id === b.FK_EVALUADOR)
    if (!nuevo) return error("Elija un evaluador sustituto distinto del evaluador actual y del evaluado.")
    const malo = largo(b.MOTIVO, "El motivo", MOTIVO_MIN, MOTIVO_MAX)
    if (malo) return error(malo)
    // El evaluador anterior pierde el acceso; quien pasa a evaluar deja de ser apoyo de esta evaluación.
    e.evaluador = { id: nuevo.id, nombre: nuevo.nombre, cargo: nuevo.cargo.toLowerCase() }
    e.apoyos = e.apoyos.filter((a) => a.nombre !== nuevo.nombre)
    return rows([{ id: e.id }])
  }),

  // --- Compromisos (D.2.FIC.2, 10 y 11) ---------------------------------------------------------------------
  http.get(`${BASE}/evaluaciones/:id/compromisos`, async ({ params }) => {
    await delay(150)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    return rows(fichaDe(r.e).compromisos.map((c) => filaCompromiso(r.e, c, r.f)))
  }),

  http.post(`${BASE}/evaluaciones/:id/compromisos`, async ({ params, request }) => {
    await delay(250)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    if (f !== "EVALUADOR" && f !== "EVALUADO") return error("Los compromisos los conciertan el evaluador y el evaluado.", 403)
    if (e.estado !== "EN_SEGUIMIENTO") return error("Solo se proponen compromisos con la evaluación En seguimiento.", 409)
    const b = (await request.json()) as { FK_COMPETENCIA?: number; COMPROMISO?: string; EVIDENCIA_ESPERADA?: string; FECHA_REVISION?: string | null }
    const comp = competenciasDe(e).find((c) => c.id === b.FK_COMPETENCIA)
    if (!comp) return error("Elija una competencia del protocolo que aplique al tipo de evaluado.")
    const malo =
      largo(b.COMPROMISO, "El compromiso", COMPROMISO_MIN, COMPROMISO_MAX) ??
      largo(b.EVIDENCIA_ESPERADA, "La evidencia esperada", EVIDENCIA_ESPERADA_MIN, EVIDENCIA_ESPERADA_MAX)
    if (malo) return error(malo)
    const rango = rangoCiclo(cicloDe(e))
    if (b.FECHA_REVISION && (b.FECHA_REVISION < rango.desde || b.FECHA_REVISION > rango.hasta)) {
      return error("La fecha de revisión va dentro del año escolar del ciclo.")
    }
    const nuevo: CompromisoMock = {
      id: nuevoIdCompromiso(),
      competenciaId: comp.id,
      competencia: comp.nombre,
      compromiso: b.COMPROMISO!.trim(),
      evidenciaEsperada: b.EVIDENCIA_ESPERADA!.trim(),
      fechaRevision: b.FECHA_REVISION || null,
      propuestoPor: { nombre: persona(), funcion: f },
      estado: "EN_CONCERTACION",
      observaciones: null,
      evidenciaAportada: false,
      creado: HOY_DESEMPENO,
      decidido: null,
    }
    fichaDe(e).compromisos.push(nuevo)
    return rows([{ id: nuevo.id }])
  }),

  http.put(`${BASE}/compromisos/:id`, async ({ params, request }) => {
    await delay(250)
    const hallado = compromisoPorId(Number(params.id))
    if (!hallado) return error("Compromiso no encontrado.", 404)
    const r = conFuncion(hallado.e.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    const c = hallado.c
    if (e.estado !== "EN_SEGUIMIENTO") return error("Solo se ajustan compromisos con la evaluación En seguimiento.", 409)
    if (c.estado !== "DEVUELTO") return error("Solo se vuelve a proponer un compromiso Devuelto.", 409)
    if (c.propuestoPor.funcion !== f) return error("Ajusta el compromiso quien lo propuso.", 403)
    const b = (await request.json()) as { FK_COMPETENCIA?: number; COMPROMISO?: string; EVIDENCIA_ESPERADA?: string; FECHA_REVISION?: string | null }
    const comp = competenciasDe(e).find((x) => x.id === b.FK_COMPETENCIA)
    if (!comp) return error("Elija una competencia del protocolo que aplique al tipo de evaluado.")
    const malo =
      largo(b.COMPROMISO, "El compromiso", COMPROMISO_MIN, COMPROMISO_MAX) ??
      largo(b.EVIDENCIA_ESPERADA, "La evidencia esperada", EVIDENCIA_ESPERADA_MIN, EVIDENCIA_ESPERADA_MAX)
    if (malo) return error(malo)
    const rango = rangoCiclo(cicloDe(e))
    if (b.FECHA_REVISION && (b.FECHA_REVISION < rango.desde || b.FECHA_REVISION > rango.hasta)) {
      return error("La fecha de revisión va dentro del año escolar del ciclo.")
    }
    Object.assign(c, {
      competenciaId: comp.id,
      competencia: comp.nombre,
      compromiso: b.COMPROMISO!.trim(),
      evidenciaEsperada: b.EVIDENCIA_ESPERADA!.trim(),
      fechaRevision: b.FECHA_REVISION || null,
      estado: "EN_CONCERTACION",
      decidido: null,
    })
    return rows([{ id: c.id }])
  }),

  http.put(`${BASE}/compromisos/:id/decision`, async ({ params, request }) => {
    await delay(250)
    const hallado = compromisoPorId(Number(params.id))
    if (!hallado) return error("Compromiso no encontrado.", 404)
    const r = conFuncion(hallado.e.id)
    if ("respuesta" in r) return r.respuesta
    if (filaCompromiso(r.e, hallado.c, r.f).puede_decidir !== "S") {
      return error("Decide el compromiso la parte que no lo propuso, mientras está En concertación.", 409)
    }
    const b = (await request.json()) as { DECISION?: "ACEPTAR" | "DEVOLVER"; OBSERVACIONES?: string | null }
    if (b.DECISION !== "ACEPTAR" && b.DECISION !== "DEVOLVER") return error("Elija la decisión.")
    if (b.DECISION === "DEVOLVER") {
      const malo = largo(b.OBSERVACIONES, "Las observaciones", OBSERVACIONES_DECISION_MIN, OBSERVACIONES_DECISION_MAX)
      if (malo) return error(malo)
    }
    Object.assign(hallado.c, {
      estado: b.DECISION === "ACEPTAR" ? "CONCERTADO" : "DEVUELTO",
      observaciones: b.DECISION === "DEVOLVER" ? b.OBSERVACIONES!.trim() : null,
      decidido: HOY_DESEMPENO,
    })
    return rows([{ id: hallado.c.id }])
  }),

  // --- Evidencias (D.2.FIC.3, 12 y 13) ----------------------------------------------------------------------
  http.get(`${BASE}/evaluaciones/:id/evidencias`, async ({ params }) => {
    await delay(150)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    return rows(
      fichaDe(r.e)
        .evidencias.filter((x) => !x.retirada)
        .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id)
        .map((x) => filaEvidencia(r.e, x)),
    )
  }),

  // JSON: TIPO, FECHA, COMPETENCIAS y ARCHIVOS (hasta 5 ids subidos antes con POST /soporte).
  http.post(`${BASE}/evaluaciones/:id/evidencias`, async ({ params, request }) => {
    await delay(300)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    if (f === "SUPERIOR") return error("El superior jerárquico no aporta evidencias.", 403)
    if (e.estado !== "EN_SEGUIMIENTO") return error("Solo se aportan evidencias con la evaluación En seguimiento.", 409)
    const b = (await request.json()) as { TIPO?: string; FECHA?: string; COMPETENCIAS?: unknown; DESCRIPCION?: string; ARCHIVOS?: unknown }
    const tipo = String(b.TIPO ?? "")
    const fecha = String(b.FECHA ?? "")
    const descripcion = String(b.DESCRIPCION ?? "")
    const ids = Array.isArray(b.COMPETENCIAS) ? b.COMPETENCIAS.map(Number) : []
    const subidos = soportesDe(b.ARCHIVOS ?? [], 0, MAX_ARCHIVOS_EVIDENCIA)
    if (!LISTAS_DESEMPENO.ED_TIPO_EVIDENCIA.some(([v]) => v === tipo)) return error("Elija el tipo de evidencia.")
    const rango = rangoCiclo(cicloDe(e))
    if (!fecha || fecha < rango.desde || fecha > rango.hasta) return error("La fecha va dentro del año escolar del ciclo.")
    if (fecha > HOY_DESEMPENO) return error("La fecha no puede ser futura.")
    const propias = competenciasDe(e)
    const competencias = ids.map((id) => propias.find((c) => c.id === id))
    if (!competencias.length || competencias.some((c) => !c)) return error("Elija una o más competencias del protocolo.")
    const malo =
      largo(descripcion, "La descripción", DESCRIPCION_EVIDENCIA_MIN, DESCRIPCION_EVIDENCIA_MAX) ??
      ("error" in subidos ? subidos.error : null) ??
      ("archivos" in subidos ? subidos.archivos.map((a) => problemaArchivoEvidencia({ name: a.nombre, size: 0 })).find(Boolean) : null) ??
      null
    if (malo || "error" in subidos) return error(malo ?? "Un archivo no se subió correctamente.")
    const nueva: EvidenciaMock = {
      id: nuevoIdEvidencia(),
      fecha,
      tipo,
      competencias: competencias.map((c) => ({ id: c!.id, nombre: c!.nombre })),
      descripcion: descripcion.trim(),
      aportadaPor: { nombre: persona(), funcion: f },
      archivos: subidos.archivos.map((a) => a.nombre),
      aportadaEl: HOY_DESEMPENO,
      retirada: null,
    }
    fichaDe(e).evidencias.push(nueva)
    return rows([{ id: nueva.id }])
  }),

  http.put(`${BASE}/evidencias/:id/retirar`, async ({ params }) => {
    await delay(250)
    const hallada = evidenciaPorId(Number(params.id))
    if (!hallada || hallada.x.retirada) return error("Evidencia no encontrada.", 404)
    const r = conFuncion(hallada.e.id)
    if ("respuesta" in r) return r.respuesta
    if (hallada.x.aportadaPor.nombre !== persona()) return error("Solo quien aportó la evidencia puede retirarla.", 403)
    if (r.e.estado !== "EN_SEGUIMIENTO") return error("La evidencia ya no se puede retirar: la evaluación tiene valoración.", 409)
    hallada.x.retirada = { fecha: HOY_DESEMPENO, por: persona() }
    return rows([{ id: hallada.x.id }])
  }),

  // --- Seguimientos (D.2.FIC.4, 14 y 14a; D.6.MIE.12) -------------------------------------------------------
  http.get(`${BASE}/evaluaciones/:id/seguimientos`, async ({ params }) => {
    await delay(150)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    return rows(fichaDe(r.e).seguimientos.map((s) => filaSeguimiento(r.e, s, r.f)))
  }),

  http.post(`${BASE}/evaluaciones/:id/seguimientos`, async ({ params, request }) => {
    await delay(250)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    if (f !== "EVALUADOR") return error("El seguimiento lo registra el evaluador.", 403)
    const b = (await request.json()) as { FK_ETAPA?: number; FECHA?: string; OBSERVACIONES?: string; ACUERDOS?: string | null }
    const s = fichaDe(e).seguimientos.find((x) => x.etapaId === b.FK_ETAPA)
    if (!s) return error("Elija una etapa de seguimiento del cronograma.")
    if (filaSeguimiento(e, s, f).puede_registrar !== "S") {
      return error(s.registrado ? "Ese seguimiento ya está registrado: no se modifica (Regla 16)." : "Ese seguimiento no se puede registrar ahora.", 409)
    }
    const x = etapa(e, s.etapaId)!
    if (!b.FECHA || b.FECHA < x.inicio || b.FECHA > HOY_DESEMPENO) return error("La fecha va desde el inicio de la etapa hasta hoy.")
    const malo =
      largo(b.OBSERVACIONES, "Las observaciones del evaluador", OBSERVACIONES_EVALUADOR_MIN, OBSERVACIONES_EVALUADOR_MAX) ??
      largo(b.ACUERDOS, "Los acuerdos", 0, ACUERDOS_MAX, false)
    if (malo) return error(malo)
    Object.assign(s, { registrado: true, fecha: b.FECHA, observacionesEvaluador: b.OBSERVACIONES!.trim(), acuerdos: b.ACUERDOS?.trim() || null })
    return rows([{ id: s.id }])
  }),

  http.put(`${BASE}/seguimientos/:id/observaciones-apoyo`, async ({ params, request }) => {
    await delay(250)
    const hallado = seguimientoPorId(Number(params.id))
    if (!hallado) return error("Seguimiento no encontrado.", 404)
    const r = conFuncion(hallado.e.id)
    if ("respuesta" in r) return r.respuesta
    if (r.f !== "APOYO") return error("Estas observaciones las registra el apoyo del evaluador.", 403)
    if (filaSeguimiento(r.e, hallado.s, r.f).puede_observar_apoyo !== "S") {
      return error(hallado.s.observacionesApoyo ? "Las observaciones del apoyo ya están registradas: no se modifican." : "Ese seguimiento no admite observaciones ahora.", 409)
    }
    const b = (await request.json()) as { FECHA?: string; OBSERVACIONES?: string }
    const x = etapa(r.e, hallado.s.etapaId)!
    if (!b.FECHA || b.FECHA < x.inicio || b.FECHA > HOY_DESEMPENO) return error("La fecha va desde el inicio de la etapa hasta hoy.")
    const malo = largo(b.OBSERVACIONES, "Las observaciones del apoyo", OBSERVACIONES_APOYO_MIN, OBSERVACIONES_APOYO_MAX)
    if (malo) return error(malo)
    Object.assign(hallado.s, { observacionesApoyo: b.OBSERVACIONES!.trim(), fechaApoyo: b.FECHA, apoyo: persona() })
    return rows([{ id: hallado.s.id }])
  }),

  http.put(`${BASE}/seguimientos/:id/observaciones-evaluado`, async ({ params, request }) => {
    await delay(250)
    const hallado = seguimientoPorId(Number(params.id))
    if (!hallado) return error("Seguimiento no encontrado.", 404)
    const r = conFuncion(hallado.e.id)
    if ("respuesta" in r) return r.respuesta
    if (r.f !== "EVALUADO") return error("Estas observaciones las registra el evaluado.", 403)
    if (filaSeguimiento(r.e, hallado.s, r.f).puede_observar_evaluado !== "S") {
      return error("Las observaciones del evaluado se registran una vez, hasta el cierre de la etapa.", 409)
    }
    const b = (await request.json()) as { OBSERVACIONES?: string }
    const malo = largo(b.OBSERVACIONES, "Las observaciones", 1, OBSERVACIONES_EVALUADO_MAX)
    if (malo) return error(malo)
    hallado.s.observacionesEvaluado = b.OBSERVACIONES!.trim()
    return rows([{ id: hallado.s.id }])
  }),
]

