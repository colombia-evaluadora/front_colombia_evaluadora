import { delay, http, HttpResponse } from "msw"

import type {
  AperturaCicloRectoresRow,
  AperturaCicloRow,
  CicloDetalleRow,
  CicloRow,
  ConteoCierreRow,
  CronogramaAperturaRow,
  EvaluacionRectorRow,
  FuncionarioRow,
  ParticipanteDetalleRow,
  ParticipanteRow,
} from "@/features/evaluacion-desempeno/api/rows"
import type { EstadoEtapa, EstadoEvaluacion, PeriodoServicio, TipoEvaluado } from "@/features/evaluacion-desempeno/api/types"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"
import {
  calcularParticipante,
  ESTADOS_SIN_TERMINAR,
  MAXIMO_PERIODOS,
  MOTIVO_MAX,
  MOTIVO_MIN,
  validarPeriodos,
} from "@/features/evaluacion-desempeno/lib/participantes"
import {
  ciclosDb,
  ESTABLECIMIENTOS,
  establecimiento,
  nuevoIdCiclo,
  superioresDb,
  USUARIOS_TERRITORIALES,
  type CicloMock,
} from "@/mocks/db/evaluacion-desempeno/ciclos"
import { cronogramasDb } from "@/mocks/db/evaluacion-desempeno/configuracion"
import {
  buscarEvaluacion,
  evaluacionesDb,
  evaluacionesDeCiclo,
  evaluacionesRectores,
  funcionariosDb,
  nuevoIdEvaluacion,
  type EvaluacionMock,
  type FuncionarioMock,
} from "@/mocks/db/evaluacion-desempeno/evaluaciones"
import { funcionActiva } from "@/mocks/db/evaluacion-desempeno/funciones"
import { LISTAS_DESEMPENO } from "@/mocks/db/evaluacion-desempeno/listas"
import { noPdfNiImagen, soportesDe as soportesSubidos } from "@/mocks/db/evaluacion-desempeno/soportes"
import { HOY_DESEMPENO } from "@/mocks/handlers/evaluacion-desempeno"

/**
 * Ciclos y participantes de Evaluación del Desempeño (D.1; contrato §3). Lo que cada persona ve y puede hacer sale de
 * la función elegida en «Ver como» (`funcionActiva()`). Ninguna respuesta lleva calificaciones, puntajes ni nivel
 * (Regla 3): las cantidades de los ciclos se cuentan en las evaluaciones sin mirar resultados.
 */
const BASE = "*/api/eval-col/evaluacion-desempeno"
const rows = <T>(data: T[], init?: ResponseInit) => HttpResponse.json({ rows: data }, init)
const error = (message: string, status = 400) => HttpResponse.json({ message }, { status })

const etiqueta = (categoria: string, valor: string) => LISTAS_DESEMPENO[categoria]?.find(([v]) => v === valor)?.[1] ?? valor
const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
const SN = (v: boolean) => (v ? ("S" as const) : ("N" as const))

// --- Quién consulta -----------------------------------------------------------------------------------------

const contexto = () => funcionActiva().contexto
const esTerritorial = () => contexto().nivel === "TERRITORIAL"
/** Administrador del establecimiento: abre y cierra sus ciclos y administra participantes. */
const esAdmEstablecimiento = () => contexto().nivel === "ESTABLECIMIENTO" && contexto().puede_gestionar_ciclos === "S"
/** Administrador territorial: ciclo de rectores, evaluadores, superiores y reapertura. */
const esAdmTerritorial = () => esTerritorial() && contexto().puede_gestionar_ciclos === "S"
const establecimientoPropio = () => contexto().establecimiento?.id ?? null
const persona = () => funcionActiva().persona

/** El ciclo, si quien consulta puede verlo: el territorial ve todos; el establecimiento, solo los suyos. */
function cicloVisible(id: number) {
  const c = ciclosDb.find((x) => x.id === id)
  if (!c) return null
  if (esTerritorial()) return c
  return c.tipo === "ESTABLECIMIENTO" && c.establecimientoId === establecimientoPropio() ? c : null
}

/** El ciclo de un establecimiento que administra quien consulta (participantes, cerrar). */
const cicloAdministrado = (id: number) => {
  const c = cicloVisible(id)
  return c && esAdmEstablecimiento() && c.tipo === "ESTABLECIMIENTO" ? c : null
}

// --- Cantidades (sin calificaciones) ------------------------------------------------------------------------

const ORDEN_ESTADOS: EstadoEvaluacion[] = ["EN_SEGUIMIENTO", "VALORADA", "NOTIFICADA", "EN_RECURSO", "EN_FIRME", "EXCLUIDA"]
const DESDE_VALORADA: EstadoEvaluacion[] = ["VALORADA", "NOTIFICADA", "EN_RECURSO", "EN_FIRME"]
const DESDE_NOTIFICADA: EstadoEvaluacion[] = ["NOTIFICADA", "EN_RECURSO", "EN_FIRME"]

/** Las anuladas dejan de mostrarse como resultado (D.2.LIS.4): no cuentan. */
const vigentes = (cicloId: number) => evaluacionesDeCiclo(cicloId).filter((e) => e.estado !== "ANULADA")

function cantidades(c: CicloMock) {
  const evs = vigentes(c.id)
  const en = (estados: EstadoEvaluacion[]) => evs.filter((e) => estados.includes(e.estado)).length
  return {
    participantes: evs.length,
    valoradas: en(DESDE_VALORADA),
    notificadas: en(DESDE_NOTIFICADA),
    en_firme: en(["EN_FIRME"]),
    excluidas: en(["EXCLUIDA"]),
  }
}

const porEstado = (c: CicloMock) =>
  ORDEN_ESTADOS.map((estado) => ({ estado, cantidad: vigentes(c.id).filter((e) => e.estado === estado).length }))

function conteoCierre(c: CicloMock): ConteoCierreRow {
  const evs = vigentes(c.id)
  const sinTerminar = evs.filter((e) => (ESTADOS_SIN_TERMINAR as readonly string[]).includes(e.estado))
  return {
    sin_terminar: sinTerminar.length,
    en_firme: evs.filter((e) => e.estado === "EN_FIRME").length,
    por_estado: ESTADOS_SIN_TERMINAR.map((estado) => ({ estado, cantidad: sinTerminar.filter((e) => e.estado === estado).length })).filter(
      (x) => x.cantidad > 0,
    ),
  }
}

const filaCiclo = (c: CicloMock, territorial: boolean): CicloRow => ({
  id: c.id,
  establecimiento: territorial ? (establecimiento(c.establecimientoId)?.nombre ?? null) : null,
  anio: c.anio,
  calendario: c.calendario,
  estado: c.estado,
  ...cantidades(c),
  puede_cerrar: SN(!territorial && esAdmEstablecimiento() && c.estado === "ABIERTO"),
  puede_reabrir: SN(territorial && esAdmTerritorial() && c.estado === "CERRADO"),
})

function paginar<T>(lista: T[], b: { PAGE_INDEX?: number; PAGE_SIZE?: number }) {
  const tam = b.PAGE_SIZE || 50
  const desde = (b.PAGE_INDEX ?? 0) * tam
  return lista.slice(desde, desde + tam).map((x) => ({ ...x, total_count: lista.length }))
}

// --- Avance del ciclo ---------------------------------------------------------------------------------------

const estadoEtapa = (inicio: string, fin: string): EstadoEtapa =>
  fin < HOY_DESEMPENO ? "TERMINADA" : inicio <= HOY_DESEMPENO ? "EN_CURSO" : "PROGRAMADA"

/**
 * Pendientes por etapa (lo calcula el back): en la valoración final, las que siguen En seguimiento; en notificación
 * y recursos, las valoradas sin notificar y las que están en recurso; en los seguimientos, lo que trae el ciclo
 * mientras no haya seguimientos en los datos (fase 3). Nulo en las Programadas.
 */
function pendientesEtapa(c: CicloMock, e: CicloMock["cronograma"]["etapas"][number], estado: EstadoEtapa) {
  if (estado === "PROGRAMADA") return null
  if (c.estado === "CERRADO") return 0
  const evs = vigentes(c.id)
  if (e.tipo === "VALORACION_FINAL") return evs.filter((x) => x.estado === "EN_SEGUIMIENTO").length
  if (e.tipo === "NOTIFICACION_RECURSOS") return evs.filter((x) => x.estado === "VALORADA" || x.estado === "EN_RECURSO").length
  if (e.tipo === "SEGUIMIENTO") return c.pendientesSeguimiento[e.id] ?? 0
  return 0
}

/** Año escolar del ciclo: del 1 de enero de su año al 31 de diciembre del año en que termina la última etapa. */
function rangoCiclo(c: CicloMock) {
  const ultimo = c.cronograma.etapas.reduce((max, e) => (e.fin > max ? e.fin : max), `${c.anio}-12-31`)
  return { desde: `${c.anio}-01-01`, hasta: `${ultimo.slice(0, 4)}-12-31` }
}

function detalleCiclo(c: CicloMock): CicloDetalleRow {
  const propio = c.tipo === "ESTABLECIMIENTO" && c.establecimientoId === establecimientoPropio()
  const admin = propio && esAdmEstablecimiento()
  const rango = rangoCiclo(c)
  return {
    id: c.id,
    tipo: c.tipo,
    establecimiento: establecimiento(c.establecimientoId)?.nombre ?? null,
    anio: c.anio,
    calendario: c.calendario,
    estado: c.estado,
    cronograma: `Versión ${c.cronograma.version} · publicado el ${fecha(c.cronograma.publicadoEl)}`,
    protocolo: `${c.protocolo.nombre} · versión ${c.protocolo.version}`,
    periodo_desde: rango.desde,
    periodo_hasta: rango.hasta,
    etapas: c.cronograma.etapas.map((e) => {
      const estado = estadoEtapa(e.inicio, e.fin)
      return { id: e.id, tipo: e.tipo, etapa: e.nombre, inicio: e.inicio, fin: e.fin, estado, pendientes: pendientesEtapa(c, e, estado) }
    }),
    por_estado: porEstado(c),
    puede_cerrar: SN(admin && c.estado === "ABIERTO"),
    puede_reabrir: SN(c.tipo === "ESTABLECIMIENTO" && esAdmTerritorial() && c.estado === "CERRADO"),
    puede_ver_participantes: SN(admin),
    puede_gestionar_participantes: SN(admin && c.estado === "ABIERTO"),
  }
}

// --- Apertura -----------------------------------------------------------------------------------------------

/**
 * Cronogramas que se pueden congelar: los que tienen una versión publicada. Si el vigente va en borrador de una
 * versión nueva, se congela la publicada (la anterior). `desde` es la fecha de apertura: el inicio de su primera etapa
 * (el cronograma no tiene un campo propio; pregunta abierta en el contrato).
 */
function cronogramasPublicados(): CronogramaAperturaRow[] {
  return cronogramasDb
    .filter((c) => c.publicado_el && c.protocolo && c.etapas.length)
    .map((c) => {
      const version = c.estado === "PUBLICADO" ? c.version : c.version - 1
      return {
        anio: c.anio,
        calendario: c.calendario,
        version,
        publicado_el: c.publicado_el!,
        protocolo: `${c.protocolo!.nombre} · versión ${c.protocolo!.version}`,
        desde: c.etapas.reduce((min, e) => (e.inicio < min ? e.inicio : min), c.etapas[0].inicio),
      }
    })
    .sort((a, b) => b.anio - a.anio || a.calendario.localeCompare(b.calendario))
}

/** Valida año y calendario contra los cronogramas publicados y su fecha de apertura. */
function cronogramaParaAbrir(anio: number, calendario: string, antesDeApertura = false) {
  const cron = cronogramasPublicados().find((c) => c.anio === anio && c.calendario === calendario)
  if (!cron) return { error: `No hay un cronograma publicado para ${anio} · calendario ${calendario}.` }
  if (cron.desde > HOY_DESEMPENO && !antesDeApertura) return { error: `El ciclo ${anio} · calendario ${calendario} se puede abrir desde el ${fecha(cron.desde)}.` }
  const fuente = cronogramasDb.find((c) => c.anio === anio && c.calendario === calendario)!
  return { cron, fuente }
}

function nuevoCiclo(establecimientoId: number | null, anio: number, calendario: string): CicloMock {
  const r = cronogramaParaAbrir(anio, calendario, establecimientoId == null)
  if ("error" in r) throw new Error(r.error)
  const { cron, fuente } = r
  const id = nuevoIdCiclo()
  return {
    id,
    tipo: establecimientoId == null ? "RECTORES" : "ESTABLECIMIENTO",
    establecimientoId,
    anio,
    calendario,
    estado: r.cron.desde > HOY_DESEMPENO ? "PROGRAMADO" : "ABIERTO",
    cronograma: {
      version: cron.version,
      publicadoEl: cron.publicado_el,
      etapas: fuente.etapas.map((e, i) => ({
        id: id * 10 + i + 1,
        tipo: e.tipo,
        nombre: e.nombre ?? etiqueta("ED_TIPO_ETAPA", e.tipo),
        inicio: e.inicio,
        fin: e.fin,
      })),
    },
    protocolo: { ...fuente.protocolo! },
    abiertoEl: HOY_DESEMPENO,
    cerradoEl: null,
    pendientesSeguimiento: {},
    apoyosCiclo: [],
    historial: [{ fecha: HOY_DESEMPENO, accion: "APERTURA", motivo: null, por: persona() }],
  }
}

/** Una evaluación En seguimiento para un funcionario (al abrir el ciclo o al agregarlo a mano). */
function nuevaEvaluacion(
  c: CicloMock,
  f: FuncionarioMock,
  datos: { periodos: PeriodoServicio[]; condicion: string; origen: "PROPUESTA" | "MANUAL"; motivo?: string },
): EvaluacionMock {
  const calculo = calcularParticipante(datos.periodos, datos.condicion)
  const r = establecimiento(f.establecimientoId)!.rector
  const { establecimientoId: _e, tipo: _t, estatuto1278: _s, ...funcionario } = f
  return {
    id: nuevoIdEvaluacion(),
    cicloId: c.id,
    establecimientoId: f.establecimientoId,
    funcionario,
    tipoEvaluado: calculo.tipoEvaluado ?? f.tipo,
    condicionVinculacion: datos.condicion,
    periodos: datos.periodos,
    mesesAcumulados: calculo.mesesAcumulados,
    elegible: calculo.elegible,
    estado: "EN_SEGUIMIENTO",
    evaluador: c.tipo === "RECTORES" ? null : { id: r.usuarioId, nombre: r.nombre, cargo: "rector" },
    apoyos: c.apoyosCiclo.filter((a) => a.id !== f.id).map((a) => ({ ...a, alcance: "CICLO" as const, desde: HOY_DESEMPENO })),
    conSolicitud: false,
    origen: datos.origen,
    exclusion: null,
    historial: datos.motivo ? [{ fecha: HOY_DESEMPENO, tipo: "INCLUSION", motivo: datos.motivo, soportes: [], por: persona() }] : [],
    fechas: { creada: HOY_DESEMPENO, valorada: null, notificada: null, enFirme: null },
  }
}

// --- Participantes ------------------------------------------------------------------------------------------

/** Estados en los que el evaluador todavía trabaja la evaluación: se le puede designar apoyo. */
const CON_APOYO: EstadoEvaluacion[] = ["EN_SEGUIMIENTO", "VALORADA", "NOTIFICADA", "EN_RECURSO"]

const SEDES_JORNADAS_APOYO = [
  { sede_id: 1, sede: "Sede principal", jornada: "MANANA", jornada_nombre: "Mañana" },
  { sede_id: 1, sede: "Sede principal", jornada: "TARDE", jornada_nombre: "Tarde" },
  { sede_id: 2, sede: "Sede El Carmen", jornada: "MANANA", jornada_nombre: "Mañana" },
]

function filaParticipante(e: EvaluacionMock, c: CicloMock): ParticipanteRow {
  const abierto = c.estado === "ABIERTO"
  return {
    id_evaluacion: e.id,
    funcionario: {
      id: e.funcionario.id,
      nombre: e.funcionario.nombre,
      tipo_documento: e.funcionario.tipoDocumento,
      documento: e.funcionario.documento,
      cargo: e.funcionario.cargo,
    },
    tipo_evaluado: e.tipoEvaluado,
    condicion_vinculacion: e.condicionVinculacion,
    meses_acumulados: e.mesesAcumulados,
    elegible: SN(e.elegible),
    estado: e.estado,
    con_solicitud: SN(e.conSolicitud),
    // Solo se excluye antes de la valoración; se reincorpora con el ciclo Abierto (D.1.PAR.2a).
    puede_excluir: SN(abierto && e.estado === "EN_SEGUIMIENTO"),
    puede_reincorporar: SN(abierto && e.estado === "EXCLUIDA"),
    puede_designar_apoyo: SN(abierto && CON_APOYO.includes(e.estado) && c.tipo === "ESTABLECIMIENTO"),
  }
}

function detalleParticipante(e: EvaluacionMock, c: CicloMock): ParticipanteDetalleRow {
  return {
    ...filaParticipante(e, c),
    periodos: e.periodos,
    evaluador: e.evaluador ? `${e.evaluador.nombre} (${e.evaluador.cargo})` : null,
    apoyos: e.apoyos.map((a) => ({ nombre: a.nombre, alcance: a.alcance })),
    origen: e.origen,
    establecimiento: establecimiento(e.establecimientoId)?.nombre ?? "",
    historial: e.historial.map((h) => ({
      fecha: h.fecha,
      tipo: h.tipo,
      motivo: h.tipo === "EXCLUSION" ? etiqueta("ED_MOTIVO_EXCLUSION", h.motivo) : h.motivo,
      soportes: h.soportes,
    })),
  }
}

const aFuncionarioRow = (f: FuncionarioMock): FuncionarioRow => ({
  id: f.id,
  nombre: f.nombre,
  tipo_documento: f.tipoDocumento,
  documento: f.documento,
  cargo: f.cargo,
})

/** Soportes de excluir y reincorporar: de 1 a 3 ids subidos antes, PDF e imágenes; devuelve sus nombres o el error. */
function soportesDe(ids: unknown): { nombres: string[] } | { error: string } {
  const r = soportesSubidos(ids, 1, 3)
  if ("error" in r) return r
  const malo = noPdfNiImagen(r.archivos)
  return malo ? { error: malo } : { nombres: r.archivos.map((a) => a.nombre) }
}

function validarMotivo(motivo: string | undefined | null) {
  const m = (motivo ?? "").trim()
  if (m.length < MOTIVO_MIN) return `El motivo debe tener al menos ${MOTIVO_MIN} caracteres.`
  if (m.length > MOTIVO_MAX) return `El motivo admite hasta ${MOTIVO_MAX} caracteres.`
  return null
}

// --- Ciclo de rectores --------------------------------------------------------------------------------------

/** El ciclo de rectores que muestra la vista: el programado o abierto más reciente. */
const cicloRectoresActual = () =>
  ciclosDb.filter((c) => c.tipo === "RECTORES" && c.estado !== "CERRADO").sort((a, b) => b.id - a.id)[0] ?? null

const filaRector = (e: EvaluacionMock): EvaluacionRectorRow => ({
  id_evaluacion: e.id,
  rector: e.funcionario.nombre,
  fk_establecimiento: e.establecimientoId,
  establecimiento: establecimiento(e.establecimientoId)?.nombre ?? "",
  fk_evaluador: e.evaluador?.id ?? null,
  evaluador_rectores: e.evaluador?.nombre ?? null,
  estado: e.estado,
})

const usuarioTerritorial = (id: number) => USUARIOS_TERRITORIALES.find((u) => u.id === id)

/**
 * Solo con mocks: con `localStorage["desempeno-mock-sin-ciclo-rectores"] = "1"` el mock arranca sin ciclo de rectores,
 * para ver el estado vacío de D.1.REC.5 (capturas). Recargar la página reinicia los datos, por eso no es un endpoint.
 */
function quitarCiclosRectores() {
  const ids = new Set(ciclosDb.filter((c) => c.tipo === "RECTORES").map((c) => c.id))
  ciclosDb.splice(0, ciclosDb.length, ...ciclosDb.filter((c) => !ids.has(c.id)))
  evaluacionesDb.splice(0, evaluacionesDb.length, ...evaluacionesDb.filter((e) => !ids.has(e.cicloId)))
}
try {
  if (globalThis.localStorage?.getItem("desempeno-mock-sin-ciclo-rectores") === "1") quitarCiclosRectores()
} catch {
  // Sin localStorage (pruebas en node): datos completos.
}

/** Contrato: docs/evaluacion-desempeno/contrato-back.md, §3 (Ciclos y participantes). */
export const evaluacionDesempenoCiclosHandlers = [
  // --- Ciclos del establecimiento (D.1.CIC) -----------------------------------------------------------------
  http.post(`${BASE}/ciclos/query`, async ({ request }) => {
    await delay(200)
    if (esTerritorial()) return error("La vista territorial usa los ciclos de los establecimientos.", 403)
    const b = (await request.json()) as { BUSCAR?: string; ANIO?: number[]; CALENDARIO?: string[]; ESTADO?: string[]; PAGE_INDEX?: number; PAGE_SIZE?: number }
    const t = (b.BUSCAR ?? "").trim().toLowerCase()
    const lista = ciclosDb
      .filter((c) => c.tipo === "ESTABLECIMIENTO" && c.establecimientoId === establecimientoPropio())
      .filter((c) => !t || String(c.anio).includes(t) || c.calendario.toLowerCase() === t)
      .filter((c) => !b.ANIO?.length || b.ANIO.includes(c.anio))
      .filter((c) => !b.CALENDARIO?.length || b.CALENDARIO.includes(c.calendario))
      .filter((c) => !b.ESTADO?.length || b.ESTADO.includes(c.estado))
      .sort((x, y) => y.anio - x.anio || x.calendario.localeCompare(y.calendario))
      .map((c) => filaCiclo(c, false))
    return rows(paginar(lista, b))
  }),

  http.get(`${BASE}/ciclos/apertura`, async () => {
    await delay(150)
    const propio = establecimiento(establecimientoPropio())
    const fila: AperturaCicloRow = {
      // Solo el sector Oficial abre ciclos, y solo quien administra el establecimiento.
      establecimientos: propio && propio.oficial && esAdmEstablecimiento() ? [{ id: propio.id, nombre: propio.nombre }] : [],
      cronogramas: cronogramasPublicados(),
      existentes: ciclosDb
        .filter((c) => c.tipo === "ESTABLECIMIENTO" && c.establecimientoId === propio?.id)
        .map((c) => ({ fk_establecimiento: c.establecimientoId!, anio: c.anio, calendario: c.calendario })),
      hoy: HOY_DESEMPENO,
    }
    return rows([fila])
  }),

  http.post(`${BASE}/ciclos`, async ({ request }) => {
    await delay(300)
    if (!esAdmEstablecimiento()) return error("Solo el Administrador del establecimiento abre ciclos.", 403)
    const b = (await request.json()) as { FK_ESTABLECIMIENTO: number; ANIO: number; CALENDARIO: string }
    const est = establecimiento(b.FK_ESTABLECIMIENTO)
    if (!est || est.id !== establecimientoPropio()) return error("No administra ese establecimiento.", 403)
    if (!est.oficial) return error("Solo los establecimientos del sector Oficial abren ciclos.")
    if (ciclosDb.some((c) => c.establecimientoId === est.id && c.anio === b.ANIO && c.calendario === b.CALENDARIO)) {
      return error(`Ya hay un ciclo ${b.ANIO} · calendario ${b.CALENDARIO} en ${est.nombre}.`, 409)
    }
    const r = cronogramaParaAbrir(b.ANIO, b.CALENDARIO)
    if ("error" in r) return error(r.error!)
    const c = nuevoCiclo(est.id, b.ANIO, b.CALENDARIO)
    ciclosDb.push(c)
    // Participantes propuestos: Estatuto docente 1278 y asignación activa en el año (guía D.1.PAR).
    const etapas = c.cronograma.etapas
    const desde = etapas.reduce((m, e) => (e.inicio < m ? e.inicio : m), etapas[0].inicio)
    const final = etapas.find((e) => e.tipo === "VALORACION_FINAL")?.fin ?? etapas[etapas.length - 1].fin
    for (const f of funcionariosDb.filter((x) => x.establecimientoId === est.id && x.estatuto1278)) {
      evaluacionesDb.push(nuevaEvaluacion(c, f, { periodos: [{ inicio: desde, fin: final, tipo: f.tipo }], condicion: "PROPIEDAD_CARRERA", origen: "PROPUESTA" }))
    }
    return rows([{ id: c.id }])
  }),

  http.get(`${BASE}/ciclos/:id`, async ({ params }) => {
    await delay(150)
    const c = cicloVisible(Number(params.id))
    return c ? rows([detalleCiclo(c)]) : error("Ciclo no encontrado.", 404)
  }),

  http.get(`${BASE}/ciclos/:id/cierre`, async ({ params }) => {
    await delay(120)
    const c = cicloVisible(Number(params.id))
    return c ? rows([conteoCierre(c)]) : error("Ciclo no encontrado.", 404)
  }),

  http.put(`${BASE}/ciclos/:id/cerrar`, async ({ params }) => {
    await delay(250)
    const c = cicloAdministrado(Number(params.id))
    if (!c) return error("Ciclo no encontrado.", 404)
    if (c.estado !== "ABIERTO") return error("El ciclo ya está cerrado.", 409)
    c.estado = "CERRADO"
    c.cerradoEl = HOY_DESEMPENO
    c.historial.push({ fecha: HOY_DESEMPENO, accion: "CIERRE", motivo: null, por: persona() })
    return rows([{ id: c.id }])
  }),

  // --- Participantes (D.1.PAR) ------------------------------------------------------------------------------
  http.post(`${BASE}/ciclos/:id/participantes/query`, async ({ params, request }) => {
    await delay(200)
    const c = cicloAdministrado(Number(params.id))
    if (!c) return error("No puede ver los participantes de este ciclo.", 403)
    const b = (await request.json()) as { BUSCAR?: string; TIPO_EVALUADO?: string[]; ELEGIBLE?: "S" | "N" | null; PAGE_INDEX?: number; PAGE_SIZE?: number }
    const t = sinTildes((b.BUSCAR ?? "").trim())
    const lista = vigentes(c.id)
      .filter((e) => !t || sinTildes(e.funcionario.nombre).includes(t) || e.funcionario.documento.includes(t.replace(/\D/g, "") || "§"))
      .filter((e) => !b.TIPO_EVALUADO?.length || b.TIPO_EVALUADO.includes(e.tipoEvaluado))
      .filter((e) => b.ELEGIBLE == null || SN(e.elegible) === b.ELEGIBLE)
      .sort((x, y) => x.id - y.id)
      .map((e) => filaParticipante(e, c))
    return rows(paginar(lista, b))
  }),

  http.get(`${BASE}/ciclos/:id/participantes/candidatos`, async ({ params }) => {
    await delay(120)
    const c = cicloAdministrado(Number(params.id))
    if (!c) return error("Ciclo no encontrado.", 404)
    const ya = new Set(evaluacionesDeCiclo(c.id).map((e) => e.funcionario.id))
    return rows(funcionariosDb.filter((f) => f.establecimientoId === c.establecimientoId && !ya.has(f.id)).map(aFuncionarioRow))
  }),

  http.get(`${BASE}/ciclos/:id/apoyos/sedes-jornadas`, async ({ params }) => {
    await delay(120)
    const c = cicloAdministrado(Number(params.id))
    if (!c) return error("Ciclo no encontrado.", 404)
    return rows(SEDES_JORNADAS_APOYO)
  }),

  http.get(`${BASE}/ciclos/:id/apoyos/candidatos`, async ({ params }) => {
    await delay(120)
    const c = cicloAdministrado(Number(params.id))
    if (!c) return error("Ciclo no encontrado.", 404)
    // Coordinadores y docentes orientadores del establecimiento (propuesta del mock: el back decide quién puede serlo).
    const tipos: TipoEvaluado[] = ["COORDINADOR", "DOCENTE_ORIENTADOR"]
    return rows(funcionariosDb.filter((f) => f.establecimientoId === c.establecimientoId && tipos.includes(f.tipo)).map(aFuncionarioRow))
  }),

  http.post(`${BASE}/ciclos/:id/participantes/calcular`, async ({ params, request }) => {
    await delay(100)
    const c = cicloAdministrado(Number(params.id))
    if (!c) return error("Ciclo no encontrado.", 404)
    const b = (await request.json()) as { PERIODOS: { INICIO: string; FIN: string; TIPO: TipoEvaluado }[]; CONDICION_VINCULACION?: string }
    const r = calcularParticipante(
      (b.PERIODOS ?? []).map((p) => ({ inicio: p.INICIO, fin: p.FIN, tipo: p.TIPO })),
      b.CONDICION_VINCULACION,
    )
    return rows([{ tipo_evaluado: r.tipoEvaluado, meses_acumulados: r.mesesAcumulados, elegible: SN(r.elegible) }])
  }),

  http.get(`${BASE}/ciclos/:id/participantes/:idEvaluacion`, async ({ params }) => {
    await delay(150)
    const c = cicloVisible(Number(params.id))
    const e = buscarEvaluacion(Number(params.idEvaluacion))
    // Lo ve quien administra el establecimiento del ciclo y, en el ciclo de rectores, la entidad territorial.
    const puede = c && (cicloAdministrado(c.id) || (c.tipo === "RECTORES" && esTerritorial()))
    if (!c || !e || e.cicloId !== c.id || !puede) return error("Participante no encontrado.", 404)
    return rows([detalleParticipante(e, c)])
  }),

  http.post(`${BASE}/ciclos/:id/participantes`, async ({ params, request }) => {
    await delay(300)
    const c = cicloAdministrado(Number(params.id))
    if (!c) return error("Ciclo no encontrado.", 404)
    if (c.estado !== "ABIERTO") return error("El ciclo está cerrado: no se agregan participantes.", 409)
    const b = (await request.json()) as {
      FK_FUNCIONARIO: number
      CONDICION_VINCULACION: string
      MOTIVO: string
      PERIODOS: { INICIO: string; FIN: string; TIPO: TipoEvaluado }[]
    }
    const f = funcionariosDb.find((x) => x.id === b.FK_FUNCIONARIO && x.establecimientoId === c.establecimientoId)
    if (!f) return error("Elija un funcionario del establecimiento.")
    if (evaluacionesDeCiclo(c.id).some((e) => e.funcionario.id === f.id)) return error(`${f.nombre} ya participa en el ciclo.`, 409)
    if (!LISTAS_DESEMPENO.ED_CONDICION_VINCULACION.some(([v]) => v === b.CONDICION_VINCULACION)) return error("Elija la condición de vinculación.")
    const motivo = validarMotivo(b.MOTIVO)
    if (motivo) return error(motivo)
    const periodos = (b.PERIODOS ?? []).map((p) => ({ inicio: p.INICIO, fin: p.FIN, tipo: p.TIPO }))
    if (!periodos.length || periodos.length > MAXIMO_PERIODOS) return error(`Registre de 1 a ${MAXIMO_PERIODOS} períodos de servicio.`)
    const errores = validarPeriodos(periodos, rangoCiclo(c))
    const i = errores.findIndex((e) => Object.keys(e).length)
    if (i >= 0) return error(`Período ${i + 1}: ${Object.values(errores[i])[0]}`)
    const e = nuevaEvaluacion(c, f, { periodos, condicion: b.CONDICION_VINCULACION, origen: "MANUAL", motivo: b.MOTIVO.trim() })
    evaluacionesDb.push(e)
    return rows([{ id_evaluacion: e.id }])
  }),

  http.post(`${BASE}/ciclos/:id/apoyos`, async ({ params, request }) => {
    await delay(250)
    const c = cicloAdministrado(Number(params.id))
    if (!c) return error("Ciclo no encontrado.", 404)
    if (c.estado !== "ABIERTO") return error("El ciclo está cerrado.", 409)
    const b = (await request.json()) as {
      FUNCIONARIOS: number[]
      ALCANCE: "CICLO" | "EVALUACION" | "SEDE_JORNADA"
      FK_EVALUACION: number | null
      FK_SEDE: number | null
      JORNADA: string | null
    }
    const apoyos = (b.FUNCIONARIOS ?? []).map((id) => funcionariosDb.find((f) => f.id === id && f.establecimientoId === c.establecimientoId))
    if (!apoyos.length) return error("Elija al menos un funcionario.")
    if (apoyos.some((a) => !a)) return error("Elija funcionarios del establecimiento.")
    const nuevos = apoyos as FuncionarioMock[]
    const agregar = (e: EvaluacionMock, alcance: "CICLO" | "EVALUACION") => {
      for (const a of nuevos) {
        if (a.id === e.funcionario.id || e.apoyos.some((x) => x.id === a.id)) continue
        e.apoyos.push({ id: a.id, nombre: a.nombre, cargo: a.cargo, alcance, desde: HOY_DESEMPENO })
      }
    }
    if (b.ALCANCE === "EVALUACION") {
      const e = buscarEvaluacion(Number(b.FK_EVALUACION))
      if (!e || e.cicloId !== c.id) return error("Elija la evaluación.")
      if (!CON_APOYO.includes(e.estado)) return error("Esta evaluación ya no admite apoyo.")
      const propio = nuevos.find((a) => a.id === e.funcionario.id)
      if (propio) return error(`${propio.nombre} no puede ser apoyo de su propia evaluación.`)
      agregar(e, "EVALUACION")
    } else if (b.ALCANCE === "CICLO") {
      for (const a of nuevos) if (!c.apoyosCiclo.some((x) => x.id === a.id)) c.apoyosCiclo.push({ id: a.id, nombre: a.nombre, cargo: a.cargo })
      vigentes(c.id).filter((e) => CON_APOYO.includes(e.estado)).forEach((e) => agregar(e, "CICLO"))
    } else if (b.ALCANCE === "SEDE_JORNADA") {
      // El mock no tiene asignaciones por sede: aplica a los docentes del ciclo que siguen en curso.
      if (!SEDES_JORNADAS_APOYO.some((s) => s.sede_id === b.FK_SEDE && s.jornada === b.JORNADA))
        return error("Elija una sede y una jornada con docentes del ciclo.")
      vigentes(c.id)
        .filter((e) => CON_APOYO.includes(e.estado) && e.tipoEvaluado === "DOCENTE")
        .forEach((e) => agregar(e, "EVALUACION"))
    } else return error("Elija el alcance.")
    return rows([{ ok: true }])
  }),

  // Excluir y reincorporar (contrato §3.2): MOTIVO y SOPORTES con los ids subidos antes.
  http.put(`${BASE}/evaluaciones/:id/excluir`, async ({ params, request }) => {
    await delay(300)
    const e = buscarEvaluacion(Number(params.id))
    const c = e ? cicloAdministrado(e.cicloId) : null
    if (!e || !c) return error("Evaluación no encontrada.", 404)
    if (c.estado !== "ABIERTO") return error("El ciclo está cerrado.", 409)
    if (e.estado !== "EN_SEGUIMIENTO") return error("Solo se excluye una evaluación En seguimiento.", 409)
    const body = (await request.json()) as { MOTIVO?: string; SOPORTES?: unknown }
    const motivo = String(body.MOTIVO ?? "")
    if (!LISTAS_DESEMPENO.ED_MOTIVO_EXCLUSION.some(([v]) => v === motivo)) return error("Elija el motivo de exclusión.")
    const soportes = soportesDe(body.SOPORTES)
    if ("error" in soportes) return error(soportes.error)
    e.estado = "EXCLUIDA"
    e.exclusion = { fecha: HOY_DESEMPENO, motivo, soportes: soportes.nombres }
    e.historial.push({ fecha: HOY_DESEMPENO, tipo: "EXCLUSION", motivo, soportes: soportes.nombres, por: persona() })
    return rows([{ id: e.id }])
  }),

  http.put(`${BASE}/evaluaciones/:id/reincorporar`, async ({ params, request }) => {
    await delay(300)
    const e = buscarEvaluacion(Number(params.id))
    const c = e ? cicloAdministrado(e.cicloId) : null
    if (!e || !c) return error("Evaluación no encontrada.", 404)
    if (c.estado !== "ABIERTO") return error("Solo se reincorpora con el ciclo Abierto.", 409)
    if (e.estado !== "EXCLUIDA") return error("La evaluación no está excluida del ciclo.", 409)
    const body = (await request.json()) as { MOTIVO?: string; SOPORTES?: unknown }
    const motivo = String(body.MOTIVO ?? "")
    const malMotivo = validarMotivo(motivo)
    if (malMotivo) return error(malMotivo)
    const soportes = soportesDe(body.SOPORTES)
    if ("error" in soportes) return error(soportes.error)
    e.estado = "EN_SEGUIMIENTO"
    e.exclusion = null
    e.historial.push({ fecha: HOY_DESEMPENO, tipo: "REINCORPORACION", motivo: motivo.trim(), soportes: soportes.nombres, por: persona() })
    return rows([{ id: e.id }])
  }),

  // --- Vista territorial (D.1.REC) --------------------------------------------------------------------------
  http.post(`${BASE}/ciclos-establecimientos/query`, async ({ request }) => {
    await delay(200)
    if (!esTerritorial()) return error("Vista solo para la entidad territorial.", 403)
    const b = (await request.json()) as { BUSCAR?: string; ANIO?: number[]; ESTADO?: string[]; PAGE_INDEX?: number; PAGE_SIZE?: number }
    const t = sinTildes((b.BUSCAR ?? "").trim())
    const lista = ciclosDb
      .filter((c) => c.tipo === "ESTABLECIMIENTO")
      .filter((c) => !t || sinTildes(establecimiento(c.establecimientoId)?.nombre ?? "").includes(t))
      .filter((c) => !b.ANIO?.length || b.ANIO.includes(c.anio))
      .filter((c) => !b.ESTADO?.length || b.ESTADO.includes(c.estado))
      .sort((x, y) => y.anio - x.anio || x.establecimientoId! - y.establecimientoId!)
      .map((c) => filaCiclo(c, true))
    return rows(paginar(lista, b))
  }),

  http.get(`${BASE}/ciclos/:id/reapertura`, async ({ params }) => {
    await delay(120)
    const c = cicloVisible(Number(params.id))
    return c ? rows([conteoCierre(c)]) : error("Ciclo no encontrado.", 404)
  }),

  http.put(`${BASE}/ciclos/:id/reabrir`, async ({ params, request }) => {
    await delay(250)
    if (!esAdmTerritorial()) return error("Solo el Administrador territorial reabre ciclos.", 403)
    const c = ciclosDb.find((x) => x.id === Number(params.id) && x.tipo === "ESTABLECIMIENTO")
    if (!c) return error("Ciclo no encontrado.", 404)
    if (c.estado !== "CERRADO") return error("Solo se reabre un ciclo Cerrado.", 409)
    const b = (await request.json()) as { MOTIVO?: string }
    const malMotivo = validarMotivo(b.MOTIVO)
    if (malMotivo) return error(malMotivo)
    c.estado = "ABIERTO"
    c.cerradoEl = null
    c.historial.push({ fecha: HOY_DESEMPENO, accion: "REAPERTURA", motivo: b.MOTIVO!.trim(), por: persona() })
    return rows([{ id: c.id }])
  }),

  http.get(`${BASE}/ciclos-rectores/actual`, async () => {
    await delay(120)
    if (!esTerritorial()) return error("Vista solo para la entidad territorial.", 403)
    const c = cicloRectoresActual()
    return rows(c ? [{ id: c.id, anio: c.anio, calendario: c.calendario, estado: c.estado }] : [])
  }),

  http.post(`${BASE}/ciclos-rectores/query`, async ({ request }) => {
    await delay(200)
    if (!esTerritorial()) return error("Vista solo para la entidad territorial.", 403)
    const b = (await request.json()) as {
      FK_CICLO?: number
      BUSCAR?: string
      ESTADO?: string[]
      EVALUADOR_RECTORES?: number[]
      PAGE_INDEX?: number
      PAGE_SIZE?: number
    }
    const c = b.FK_CICLO ? ciclosDb.find((x) => x.id === b.FK_CICLO && x.tipo === "RECTORES") : cicloRectoresActual()
    if (!c) return rows([])
    const t = sinTildes((b.BUSCAR ?? "").trim())
    const lista = vigentes(c.id)
      .filter((e) => !t || sinTildes(e.funcionario.nombre).includes(t) || sinTildes(establecimiento(e.establecimientoId)?.nombre ?? "").includes(t))
      .filter((e) => !b.ESTADO?.length || b.ESTADO.includes(e.estado))
      .filter((e) => !b.EVALUADOR_RECTORES?.length || (e.evaluador != null && b.EVALUADOR_RECTORES.includes(e.evaluador.id)))
      .sort((x, y) => x.establecimientoId - y.establecimientoId)
      .map(filaRector)
    return rows(paginar(lista, b))
  }),

  http.get(`${BASE}/ciclos-rectores/apertura`, async () => {
    await delay(150)
    const oficiales = ESTABLECIMIENTOS.filter((e) => e.oficial)
    const fila: AperturaCicloRectoresRow = {
      cronogramas: cronogramasPublicados(),
      existentes: ciclosDb.filter((c) => c.tipo === "RECTORES").map((c) => ({ anio: c.anio, calendario: c.calendario })),
      elegibles: oficiales.filter((e) => e.rector.elegible).length,
      total: oficiales.length,
      hoy: HOY_DESEMPENO,
    }
    return rows([fila])
  }),

  http.post(`${BASE}/ciclos-rectores`, async ({ request }) => {
    await delay(300)
    if (!esAdmTerritorial()) return error("Solo el Administrador territorial abre el ciclo de rectores.", 403)
    const b = (await request.json()) as { ANIO: number; CALENDARIO: string }
    if (ciclosDb.some((c) => c.tipo === "RECTORES" && c.anio === b.ANIO && c.calendario === b.CALENDARIO)) {
      return error(`Ya hay un ciclo de rectores ${b.ANIO} · calendario ${b.CALENDARIO}.`, 409)
    }
    const r = cronogramaParaAbrir(b.ANIO, b.CALENDARIO, true)
    if ("error" in r) return error(r.error!)
    const c = nuevoCiclo(null, b.ANIO, b.CALENDARIO)
    ciclosDb.push(c)
    evaluacionesDb.push(...evaluacionesRectores(c, nuevoIdEvaluacion, false))
    return rows([{ id: c.id }])
  }),

  http.get(`${BASE}/ciclos-rectores/:id/evaluadores`, async ({ params }) => {
    await delay(100)
    if (!esTerritorial()) return error("Vista solo para la entidad territorial.", 403)
    const vistos = new Map<number, string>()
    for (const e of evaluacionesDeCiclo(Number(params.id))) if (e.evaluador) vistos.set(e.evaluador.id, e.evaluador.nombre)
    return rows([...vistos].map(([id, nombre]) => ({ id, nombre })))
  }),

  http.post(`${BASE}/ciclos-rectores/:id/evaluadores`, async ({ params, request }) => {
    await delay(250)
    if (!esAdmTerritorial()) return error("Solo el Administrador territorial asigna evaluadores de rectores.", 403)
    const c = ciclosDb.find((x) => x.id === Number(params.id) && x.tipo === "RECTORES")
    if (!c) return error("Ciclo no encontrado.", 404)
    const b = (await request.json()) as {
      ASIGNAR_POR: "GRUPO" | "RECTOR"
      ESTABLECIMIENTOS?: number[]
      EVALUACIONES?: number[]
      FK_USUARIO: number
      ACTO_DESIGNACION?: string | null
    }
    const u = usuarioTerritorial(b.FK_USUARIO)
    if (!u) return error("Solo usuarios con rol territorial.")
    if ((b.ACTO_DESIGNACION ?? "").length > 200) return error("El acto de designación admite hasta 200 caracteres.")
    const superior = superioresDb.find((s) => s.aplicaA === "CICLO_RECTORES" && s.cicloId === c.id)
    if (superior?.usuarioId === u.id) return error(`${u.nombre} es el superior jerárquico del ciclo de rectores: no puede ser evaluador.`)
    const objetivo =
      b.ASIGNAR_POR === "GRUPO"
        ? evaluacionesDeCiclo(c.id).filter((e) => b.ESTABLECIMIENTOS?.includes(e.establecimientoId))
        : evaluacionesDeCiclo(c.id).filter((e) => b.EVALUACIONES?.includes(e.id))
    if (!objetivo.length) return error(b.ASIGNAR_POR === "GRUPO" ? "Elija al menos un establecimiento." : "Elija al menos un rector.")
    // Cambiar un evaluador ya asignado es una reasignación (informe, Sección 3.3): aquí solo se llenan los vacíos.
    const sinEvaluador = objetivo.filter((e) => !e.evaluador)
    if (!sinEvaluador.length) {
      return error("No se asignó el evaluador: ningún rector elegido está pendiente de evaluador. Para cambiar uno ya asignado, use «Reasignar evaluador».")
    }
    for (const e of sinEvaluador) e.evaluador = { id: u.id, nombre: u.nombre, cargo: u.rol }
    return rows([{ actualizadas: sinEvaluador.length }])
  }),

  http.post(`${BASE}/superiores-jerarquicos`, async ({ request }) => {
    await delay(250)
    if (!esAdmTerritorial()) return error("Solo el Administrador territorial asigna superiores jerárquicos.", 403)
    const b = (await request.json()) as {
      APLICA_A: "CICLO_RECTORES" | "ESTABLECIMIENTOS"
      FK_CICLO?: number | null
      ESTABLECIMIENTOS?: number[]
      FK_USUARIO: number
      ACTO_DESIGNACION?: string | null
    }
    const u = usuarioTerritorial(b.FK_USUARIO)
    if (!u) return error("Solo usuarios con rol territorial.")
    if ((b.ACTO_DESIGNACION ?? "").length > 200) return error("El acto de designación admite hasta 200 caracteres.")
    if (b.APLICA_A === "CICLO_RECTORES") {
      const c = ciclosDb.find((x) => x.id === b.FK_CICLO && x.tipo === "RECTORES")
      if (!c) return error("Elija el ciclo de rectores.")
      if (evaluacionesDeCiclo(c.id).some((e) => e.evaluador?.id === u.id)) {
        return error(`${u.nombre} es evaluador de rectores en este ciclo: el superior jerárquico debe ser distinto del evaluador de cada caso.`)
      }
    } else if (b.APLICA_A !== "ESTABLECIMIENTOS") return error("Elija a qué aplica.")
    const establecimientos = b.ESTABLECIMIENTOS?.length ? b.ESTABLECIMIENTOS : ESTABLECIMIENTOS.filter((e) => e.oficial).map((e) => e.id)
    const previa = superioresDb.findIndex((s) => s.aplicaA === b.APLICA_A && (b.APLICA_A === "ESTABLECIMIENTOS" || s.cicloId === b.FK_CICLO))
    const designacion = {
      id: superioresDb.reduce((m, s) => Math.max(m, s.id), 0) + 1,
      aplicaA: b.APLICA_A,
      cicloId: b.APLICA_A === "CICLO_RECTORES" ? (b.FK_CICLO ?? null) : null,
      establecimientos,
      usuarioId: u.id,
      acto: b.ACTO_DESIGNACION?.trim() || null,
      fecha: HOY_DESEMPENO,
    }
    if (previa >= 0) superioresDb.splice(previa, 1, designacion)
    else superioresDb.push(designacion)
    return rows([{ id: designacion.id }])
  }),

  http.get(`${BASE}/usuarios-territoriales`, async () => {
    await delay(100)
    return rows(USUARIOS_TERRITORIALES.map((u) => ({ id: u.id, nombre: u.nombre, rol: u.rol })))
  }),
]
