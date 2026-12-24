import { delay, http } from "msw"
import { soportesDe } from "@/mocks/db/evaluacion-desempeno/soportes"

import type { EvaluacionAnteriorRow, MiEvaluacionRow } from "@/features/evaluacion-desempeno/api/rows"
import type { EstadoEvaluacion, TipoRecurso } from "@/features/evaluacion-desempeno/api/types"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"
import {
  CAUSAL_SOLICITUD_MAX,
  EXTENSIONES_SOPORTE_RECURSO,
  EXTENSIONES_SOPORTE_SOLICITUD,
  MAX_SOPORTES_RECURSO,
  MAX_SOPORTES_SOLICITUD,
  MOTIVOS_RECURSO_MAX,
  problemaSoporte,
  resumenCompromisos,
  resumenSeguimientos,
  TEXTO_PLAZO_RECURSO,
  tiposRecursoPermitidos,
} from "@/features/evaluacion-desempeno/lib/mi-evaluacion"
import { establecimiento } from "@/mocks/db/evaluacion-desempeno/ciclos"
import { parametrosDb } from "@/mocks/db/evaluacion-desempeno/configuracion"
import { evaluacionesDb, type EvaluacionMock } from "@/mocks/db/evaluacion-desempeno/evaluaciones"
import { competenciasDe, fichaDe, nuevoIdEvidencia } from "@/mocks/db/evaluacion-desempeno/ficha"
import {
  presentarRecurso,
  presentarSolicitud,
  recursoPresentado,
  recursoResuelto,
  recursosDe,
  solicitudesDe,
  solicitudPresentada,
} from "@/mocks/db/evaluacion-desempeno/recursos"
import { calculoDe, resultadoDe, sumarDiasHabiles, valoracionesDe } from "@/mocks/db/evaluacion-desempeno/valoracion"
import { HOY_DESEMPENO } from "@/mocks/handlers/evaluacion-desempeno"
import {
  cicloDe,
  error,
  etapasDe,
  fichaEvaluacion,
  largo,
  persona,
  rows,
  SN,
  superiorDe,
} from "@/mocks/handlers/evaluacion-desempeno-evaluaciones"

/**
 * Mi evaluación (D.6; contrato §7): la opción personal de todo funcionario evaluable. Responde la evaluación en curso
 * de la persona elegida en «Ver como» (la propia, nunca otra) con la función evaluado; sin evaluación, `rows: []`
 * (D.6.MIE.6). Las pestañas usan los endpoints de la ficha con el id de la evaluación propia.
 *
 * Reserva (Regla 3 y 18): antes de Notificada no se manda la calificación, el nivel ni los promedios (`resultado`
 * nulo); desde Notificada, solo lo registrado. Los recursos y la recusación quedan en `recursos.ts` para la fase 5.
 */
const BASE = "*/api/eval-col/evaluacion-desempeno"

const DESDE_NOTIFICADA: EstadoEvaluacion[] = ["NOTIFICADA", "EN_RECURSO", "EN_FIRME"]
/** Estados en que el evaluado puede recusar al evaluador (D.6.MIE.1 y 2 ofrecen la solicitud en seguimiento y notificada). */
const RECUSABLE: EstadoEvaluacion[] = ["EN_SEGUIMIENTO", "VALORADA", "NOTIFICADA"]

/** Hora local `HH:mm` (la fecha la fija HOY_DESEMPENO). */
const ahora = () => `${HOY_DESEMPENO}T${new Date().toTimeString().slice(0, 5)}`

/**
 * La evaluación en curso de quien consulta: la suya en un ciclo abierto (la más reciente), sin las excluidas ni las
 * anuladas. El mock la busca por el nombre de la persona de «Ver como».
 */
export function miEvaluacionActual(): EvaluacionMock | null {
  const yo = persona()
  const propias = evaluacionesDb.filter(
    (e) => e.funcionario.nombre === yo && e.estado !== "EXCLUIDA" && e.estado !== "ANULADA" && cicloDe(e)?.estado === "ABIERTO",
  )
  return propias.sort((a, b) => cicloDe(b).anio - cicloDe(a).anio)[0] ?? null
}

const notificadaEl = (e: EvaluacionMock) => (DESDE_NOTIFICADA.includes(e.estado) ? e.fechas.notificada : null)
const recursoHasta = (e: EvaluacionMock) => {
  const n = notificadaEl(e)
  return n ? sumarDiasHabiles(n, parametrosDb.plazo_interponer_recursos) : null
}
const tiposDe = (e: EvaluacionMock): TipoRecurso[] =>
  tiposRecursoPermitidos({ estado: e.estado, hoy: HOY_DESEMPENO, recursoHasta: recursoHasta(e), presentados: recursosDe(e).map((r) => r.tipo) })

/** Venció la etapa de valoración final sin que se haya hecho (art. 12, D.6.MIE.5). */
function valoracionVencida(e: EvaluacionMock) {
  const final = etapasDe(e).find((x) => x.tipo === "VALORACION_FINAL")
  return e.estado === "EN_SEGUIMIENTO" && Boolean(final) && final!.fin < HOY_DESEMPENO
}

function motivoNoRecurso(e: EvaluacionMock): string | null {
  const presentado = recursoPresentado(e)
  if (presentado) return `Ya presentó un recurso el ${fecha(presentado.presentado)}. ${TEXTO_PLAZO_RECURSO}`
  if (!DESDE_NOTIFICADA.includes(e.estado)) return "El recurso se presenta cuando la evaluación esté notificada."
  if (e.estado === "EN_FIRME") return "La evaluación está en firme."
  const hasta = recursoHasta(e)
  if (hasta && HOY_DESEMPENO > hasta) return `Venció el plazo para presentar recursos (hasta el ${fecha(hasta)}).`
  if (!tiposDe(e).length) return "Ya presentó los recursos que proceden."
  return null
}

function motivoNoRecusa(e: EvaluacionMock): string | null {
  // Solo la recusación: el impedimento del evaluador no impide al evaluado recusar.
  const s = solicitudesDe(e).find((x) => x.tipo === "RECUSACION" && x.estado === "PRESENTADA")
  if (s) return `Ya presentó una solicitud sobre el evaluador el ${fecha(s.presentada)}: está por decidirse.`
  if (!e.evaluador) return "La evaluación aún no tiene evaluador."
  if (!RECUSABLE.includes(e.estado)) return "La solicitud sobre el evaluador ya no procede en este estado de la evaluación."
  return null
}

function motivoNoSolicita(e: EvaluacionMock): string | null {
  if (e.solicitudEvaluacion) return `Ya la solicitó el ${fecha(e.solicitudEvaluacion.fecha)}.`
  if (!valoracionVencida(e)) return "Se solicita cuando vence la etapa de valoración sin que se haya hecho."
  return null
}

/** Calificación final, nivel y promedios de la valoración final: solo desde Notificada y solo lo registrado. */
function resultado(e: EvaluacionMock): MiEvaluacionRow["resultado"] {
  if (!DESDE_NOTIFICADA.includes(e.estado)) return null
  const registradas = valoracionesDe(e).filter((v) => v.estado === "REGISTRADA")
  const final = registradas.find((v) => v.tipo === "VALORACION_FINAL")
  if (!final) return null
  const r = resultadoDe(e)
  const c = calculoDe(e, final)
  return {
    calificacion_final: r.calificacionFinal,
    nivel: r.nivel,
    promedio_funcional: c.promedioFuncional,
    promedio_comportamental: c.promedioComportamental,
  }
}

export function filaMiEvaluacion(e: EvaluacionMock): MiEvaluacionRow {
  const ficha = fichaEvaluacion(e, "EVALUADO")
  const { compromisos, seguimientos } = fichaDe(e)
  const etapas = etapasDe(e)
  const autorizacion = e.autorizacionElectronica
  const presentado = recursoPresentado(e)
  const resuelto = recursoResuelto(e)
  const motivos = { presentar_recurso: motivoNoRecurso(e), recusar: motivoNoRecusa(e), solicitar_evaluacion: motivoNoSolicita(e) }
  return {
    ...ficha,
    autoriza_notificacion_electronica: SN(Boolean(autorizacion?.autoriza)),
    autorizada_el: autorizacion?.autoriza ? autorizacion.autorizadaEl : null,
    correo: autorizacion?.correo ?? null,
    notificada_el: notificadaEl(e),
    recurso_hasta: recursoHasta(e),
    en_firme_desde: e.estado === "EN_FIRME" ? e.fechas.enFirme : null,
    resultado: resultado(e),
    resumen_seguimientos: resumenSeguimientos(
      seguimientos.map((s) => ({ etapa: etapas.find((x) => x.id === s.etapaId)?.nombre ?? "Seguimiento", registrado: s.registrado, fecha: s.fecha })),
    ),
    resumen_compromisos: resumenCompromisos(compromisos.map((c) => c.estado)),
    tipos_recurso: tiposDe(e),
    recurso_presentado: presentado ? { id: presentado.id, tipo: presentado.tipo, presentado: presentado.presentado, resolver_hasta: presentado.resolverHasta } : null,
    // Fase 5: el aviso del recurso resuelto, sin calificaciones (las ve en su detalle y en la valoración).
    recurso_resuelto: resuelto?.resolucion
      ? { id: resuelto.id, tipo: resuelto.tipo, resuelto: resuelto.resolucion.resueltoEl, decision: resuelto.resolucion.decision }
      : null,
    solicitud_presentada_el: solicitudPresentada(e)?.presentada ?? null,
    evaluacion_solicitada_el: e.solicitudEvaluacion?.fecha ?? null,
    dias_resolver_recursos: parametrosDb.dias_resolver_recursos,
    puede: {
      ...ficha.puede,
      presentar_recurso: SN(motivos.presentar_recurso == null),
      recusar: SN(motivos.recusar == null),
      solicitar_evaluacion: SN(motivos.solicitar_evaluacion == null),
      // Antes de notificar: después ya no aplica (D.6.MIE.1).
      autorizar_notificacion: SN(e.estado === "EN_SEGUIMIENTO" || e.estado === "VALORADA"),
    },
    motivos,
  }
}

/** La evaluación propia o la respuesta 404 (quien no tiene evaluación no presenta nada). */
function mia(): { e: EvaluacionMock } | { respuesta: Response } {
  const e = miEvaluacionActual()
  return e ? { e } : { respuesta: error("No tiene una evaluación de desempeño en curso.", 404) }
}

/** Evidencia del sistema (D.7.SIS): decisión por evaluación; el resumen, con las cifras del prototipo (Período 2). */
const decisionesSistema = new Map<number, "ADJUNTADA" | "DESCARTADA">()
const resumenesAdjuntados = new Map<number, number>()
const PERIODO_SISTEMA = "Período 2"
const INDICADORES_SISTEMA = [
  { id: "programadas", indicador: "Ejecuciones programadas", valor: 4, unidad: "CANTIDAD" },
  { id: "en_curso", indicador: "Ejecuciones en curso", valor: 6, unidad: "CANTIDAD" },
  { id: "por_calificar", indicador: "Ejecuciones por calificar", valor: 1, unidad: "CANTIDAD" },
  { id: "retrasadas", indicador: "Ejecuciones retrasadas", valor: 0, unidad: "CANTIDAD" },
  { id: "resultados", indicador: "Resultados registrados (de los esperados)", valor: 96, unidad: "PORCENTAJE" },
  { id: "asistencias", indicador: "Asistencias pendientes", valor: 2, unidad: "CANTIDAD" },
] as const

function filaSistema(e: EvaluacionMock) {
  const decision = decisionesSistema.get(e.id) ?? null
  return {
    disponible: true,
    periodo: PERIODO_SISTEMA,
    indicadores: INDICADORES_SISTEMA,
    decision,
    descripcion_sugerida: `Resumen de Seguimiento de la enseñanza, ${PERIODO_SISTEMA}`,
    puede_decidir: decision == null && e.estado === "EN_SEGUIMIENTO",
  }
}

/** null si el evaluado puede decidir sobre el resumen; si no, la respuesta de error. */
function noDecide(e: EvaluacionMock) {
  if (e.estado !== "EN_SEGUIMIENTO") return error("Solo se aportan evidencias con la evaluación En seguimiento.", 409)
  if (decisionesSistema.has(e.id)) return error("Ya decidió sobre el resumen de este período.")
  return null
}

export const evaluacionDesempenoMiEvaluacionHandlers = [
  http.get(`${BASE}/mi-evaluacion/evidencia-sistema`, async () => {
    await delay(200)
    const e = miEvaluacionActual()
    return rows(e ? [filaSistema(e)] : [])
  }),

  http.post(`${BASE}/mi-evaluacion/evidencia-sistema`, async ({ request }) => {
    await delay(300)
    const r = mia()
    if ("respuesta" in r) return r.respuesta
    const { e } = r
    const no = noDecide(e)
    if (no) return no
    const b = (await request.json()) as { COMPETENCIAS?: unknown; DESCRIPCION?: string }
    const ids = Array.isArray(b.COMPETENCIAS) ? b.COMPETENCIAS.map(Number) : []
    const propias = competenciasDe(e)
    const competencias = ids.map((id) => propias.find((c) => c.id === id))
    if (!competencias.length || competencias.some((c) => !c)) return error("Elija una o más competencias del protocolo.")
    const malo = largo(b.DESCRIPCION, "La descripción", 10, 300)
    if (malo) return error(malo)
    const id = nuevoIdEvidencia()
    fichaDe(e).evidencias.push({
      id,
      fecha: HOY_DESEMPENO,
      tipo: "REGISTRO_ACADEMICO",
      competencias: competencias.map((c) => ({ id: c!.id, nombre: c!.nombre })),
      descripcion: String(b.DESCRIPCION).trim(),
      aportadaPor: { nombre: persona(), funcion: "EVALUADO" },
      archivos: [],
      aportadaEl: HOY_DESEMPENO,
      retirada: null,
    })
    decisionesSistema.set(e.id, "ADJUNTADA")
    resumenesAdjuntados.set(e.id, id)
    return rows([{ id }], { status: 201 })
  }),

  http.get(`${BASE}/evaluaciones/:id/resumenes-sistema`, async ({ params }) => {
    await delay(150)
    const evidencia = resumenesAdjuntados.get(Number(params.id))
    return rows(evidencia ? [{ fk_evidencia: evidencia, periodo: PERIODO_SISTEMA, indicadores: INDICADORES_SISTEMA }] : [])
  }),

  http.put(`${BASE}/mi-evaluacion/evidencia-sistema/descartar`, async () => {
    await delay(200)
    const r = mia()
    if ("respuesta" in r) return r.respuesta
    const no = noDecide(r.e)
    if (no) return no
    decisionesSistema.set(r.e.id, "DESCARTADA")
    return rows([{ id: r.e.id }])
  }),

  http.get(`${BASE}/mi-evaluacion`, async () => {
    await delay(250)
    const e = miEvaluacionActual()
    return rows(e ? [filaMiEvaluacion(e)] : [])
  }),

  http.get(`${BASE}/mi-evaluacion/anteriores`, async () => {
    await delay(250)
    const yo = persona()
    const actual = miEvaluacionActual()
    const anteriores = evaluacionesDb
      .filter((x) => x.funcionario.nombre === yo && x.estado === "EN_FIRME" && x.id !== actual?.id)
      .sort((a, b) => cicloDe(b).anio - cicloDe(a).anio)
    return rows<EvaluacionAnteriorRow>(
      anteriores.map((x) => ({
        id: x.id,
        ciclo: cicloDe(x).anio,
        establecimiento: establecimiento(x.establecimientoId)?.nombre ?? "",
        en_firme_desde: x.fechas.enFirme,
        // Solo el nivel: nunca puntajes ni la calificación (D.6.MIE.11).
        nivel: resultadoDe(x).nivel,
        fk_protocolo_pdf: null,
        total_count: anteriores.length,
      })),
    )
  }),

  http.put(`${BASE}/mi-evaluacion/notificacion-electronica`, async ({ request }) => {
    await delay(250)
    const r = mia()
    if ("respuesta" in r) return r.respuesta
    const { e } = r
    if (e.estado !== "EN_SEGUIMIENTO" && e.estado !== "VALORADA") return error("La evaluación ya está notificada.", 409)
    const b = (await request.json()) as { AUTORIZA?: string }
    if (b.AUTORIZA !== "S" && b.AUTORIZA !== "N") return error("Indique si autoriza la notificación electrónica.")
    const autoriza = b.AUTORIZA === "S"
    const correo = e.autorizacionElectronica?.correo ?? ""
    e.autorizacionElectronica = { autoriza, autorizadaEl: autoriza ? ahora() : null, correo }
    return rows([{ autoriza: b.AUTORIZA, autorizada_el: e.autorizacionElectronica.autorizadaEl }])
  }),

  // JSON: TIPO, MOTIVOS y SOPORTES (ids subidos antes con POST /soporte).
  http.post(`${BASE}/mi-evaluacion/recursos`, async ({ request }) => {
    await delay(400)
    const r = mia()
    if ("respuesta" in r) return r.respuesta
    const { e } = r
    const b = (await request.json()) as { TIPO?: string; MOTIVOS?: string; SOPORTES?: unknown }
    const tipo = String(b.TIPO ?? "") as TipoRecurso
    if (tipo !== "REPOSICION" && tipo !== "APELACION") return error("Elija el tipo de recurso.")
    const malo = largo(b.MOTIVOS, "Los motivos", 1, MOTIVOS_RECURSO_MAX)
    if (malo) return error(malo)
    const subidos = soportesDe(b.SOPORTES ?? [], 0, MAX_SOPORTES_RECURSO)
    if ("error" in subidos) return error(subidos.error)
    const soportes = subidos.archivos.map((a) => ({ name: a.nombre, size: 0 }))
    for (const f of soportes) {
      const p = problemaSoporte(f, EXTENSIONES_SOPORTE_RECURSO)
      if (p) return error(p)
    }
    const motivo = motivoNoRecurso(e)
    if (motivo) return error(motivo, 409)
    if (!tiposDe(e).includes(tipo)) {
      return error(tipo === "APELACION" ? "La apelación solo procede con la evaluación notificada." : "Ya presentó un recurso de reposición.", 409)
    }
    const nuevo = presentarRecurso(e, { tipo, motivos: String(b.MOTIVOS).trim(), soportes: soportes.map((f) => f.name), presentado: ahora() })
    return rows([{ id: nuevo.id, plazo: TEXTO_PLAZO_RECURSO, resolver_hasta: nuevo.resolverHasta }], { status: 201 })
  }),

  // JSON: CAUSAL y SOPORTES (ids subidos antes con POST /soporte).
  http.post(`${BASE}/mi-evaluacion/recusacion`, async ({ request }) => {
    await delay(400)
    const r = mia()
    if ("respuesta" in r) return r.respuesta
    const { e } = r
    const b = (await request.json()) as { CAUSAL?: string; SOPORTES?: unknown }
    const malo = largo(b.CAUSAL, "La causal y los hechos", 1, CAUSAL_SOLICITUD_MAX)
    if (malo) return error(malo)
    const subidos = soportesDe(b.SOPORTES ?? [], 0, MAX_SOPORTES_SOLICITUD)
    if ("error" in subidos) return error(subidos.error)
    const soportes = subidos.archivos.map((a) => ({ name: a.nombre, size: 0 }))
    for (const f of soportes) {
      const p = problemaSoporte(f, EXTENSIONES_SOPORTE_SOLICITUD)
      if (p) return error(p)
    }
    const motivo = motivoNoRecusa(e)
    if (motivo) return error(motivo, 409)
    const s = presentarSolicitud(e, {
      tipo: "RECUSACION",
      causal: String(b.CAUSAL).trim(),
      soportes: soportes.map((f) => f.name),
      presentada: ahora(),
      presentadaPor: { nombre: e.funcionario.nombre, funcion: "EVALUADO" },
    })
    return rows([{ id: s.id }], { status: 201 })
  }),

  // Apertura de la notificación electrónica: el mock no simula el correo; responde que no había nada por abrir.
  http.post(`${BASE}/mi-evaluacion/notificacion-electronica/abrir`, async () => {
    await delay(100)
    return rows([{ abierta: "N", notificada_el: null }])
  }),

  http.post(`${BASE}/mi-evaluacion/solicitar-evaluacion`, async () => {
    await delay(300)
    const r = mia()
    if ("respuesta" in r) return r.respuesta
    const { e } = r
    const motivo = motivoNoSolicita(e)
    if (motivo) return error(motivo, 409)
    const superior = superiorDe(e)
    const avisados = [
      ...(e.evaluador ? [`${e.evaluador.nombre} (evaluador)`] : []),
      ...(superior ? [`${superior} (superior jerárquico)`] : []),
    ]
    e.solicitudEvaluacion = { fecha: HOY_DESEMPENO, avisados }
    return rows([{ avisados }])
  }),
]
