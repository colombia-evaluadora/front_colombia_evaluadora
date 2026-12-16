import { delay, http } from "msw"

import type {
  AccionPlanRow,
  CompetenciaBorradorBody,
  CompetenciaPreliminarRow,
  NotificacionRow,
  PlanRow,
  PreliminarRow,
  RegistroValoracionRow,
  ValoracionesRow,
  ValoracionRow,
} from "@/features/evaluacion-desempeno/api/rows"
import type { EstadoAccionPlan, EstadoEvaluacion, FuncionEvaluacion, TipoNotificacion } from "@/features/evaluacion-desempeno/api/types"
import { fecha as formatoFecha } from "@/features/evaluacion-desempeno/lib/formato"
import {
  ACCION_MAX,
  ACCION_MIN,
  AVANCE_MAX,
  AVANCE_MIN,
  competenciasIncompletas,
  esSegundaNoSatisfactoria,
  estadoPlan,
  LUGAR_MAX,
  LUGAR_MIN,
  nivelDe,
  OBSERVACIONES_ACCION_MAX,
  OBSERVACIONES_ACCION_MIN,
  OBSERVACIONES_GENERALES_MAX,
  puedeCerrarPlan,
  puntajeValido,
  RESPONSABLE_MAX,
  RESPONSABLE_MIN,
  SUSTENTO_MAX,
} from "@/features/evaluacion-desempeno/lib/valoracion"
import { parametrosDb } from "@/mocks/db/evaluacion-desempeno/configuracion"
import { evaluacionesDb, type EvaluacionMock } from "@/mocks/db/evaluacion-desempeno/evaluaciones"
import { competenciasDe, fichaDe } from "@/mocks/db/evaluacion-desempeno/ficha"
import { LISTAS_DESEMPENO } from "@/mocks/db/evaluacion-desempeno/listas"
import {
  calculoDe,
  nivelAnterior,
  nuevoIdAccion,
  nuevoIdNotificacion,
  planDe,
  resultadoDe,
  sumarDiasHabiles,
  valoracionesDe,
  type CompetenciaEscritaMock,
  type NotificacionMock,
  type ValoracionMock,
} from "@/mocks/db/evaluacion-desempeno/valoracion"
import { HOY_DESEMPENO } from "@/mocks/handlers/evaluacion-desempeno"
import { soportesDe } from "@/mocks/db/evaluacion-desempeno/soportes"
import { cicloDe, conFuncion, error, largo, persona, rows, SN } from "@/mocks/handlers/evaluacion-desempeno-evaluaciones"

/**
 * Valoración, valoración preliminar, notificación y plan de desarrollo (D.2.FIC.5 a 20, fase 3b; contrato §4.6 a §4.9).
 * Lo que cada persona recibe sale de su FUNCIÓN en la evaluación (`conFuncion`). Regla 3: puntajes, calificaciones y
 * nivel solo van al evaluador (y al evaluado desde Notificada); el apoyo, el superior y quien administra el
 * establecimiento no los reciben, ni en la notificación ni en el plan.
 */
const BASE = "*/api/eval-col/evaluacion-desempeno"

const DESDE_VALORADA: EstadoEvaluacion[] = ["VALORADA", "NOTIFICADA", "EN_RECURSO", "EN_FIRME"]
const DESDE_NOTIFICADA: EstadoEvaluacion[] = ["NOTIFICADA", "EN_RECURSO", "EN_FIRME"]

// --- Valoración (§4.6) ------------------------------------------------------------------------------------

const nombreCompetencia = (e: EvaluacionMock, id: number) => competenciasDe(e).find((c) => c.id === id)?.nombre ?? ""

function evidenciasAsociadas(e: EvaluacionMock, ids: number[]) {
  const carpeta = fichaDe(e).evidencias
  return ids.flatMap((id) => {
    const x = carpeta.find((v) => v.id === id && !v.retirada)
    return x ? [{ id: x.id, descripcion: x.descripcion }] : []
  })
}

/** Por qué no se puede registrar la valoración (null si se puede). */
function motivoNoRegistra(e: EvaluacionMock, v: ValoracionMock, f: FuncionEvaluacion): string | null {
  if (f !== "EVALUADOR") return "La valoración la registra el evaluador."
  if (v.estado === "REGISTRADA") return "La valoración ya está registrada: no se modifica."
  if (e.estado !== "EN_SEGUIMIENTO") return "La evaluación ya no está En seguimiento."
  if (e.conSolicitud) return "Hay una solicitud sobre el evaluador sin decidir: la valoración se registra cuando se decida."
  if (v.inicio > HOY_DESEMPENO) return `La etapa de la ${v.nombre.toLowerCase()} empieza el ${formatoFecha(v.inicio)}.`
  const anterior = valoracionesDe(e).find((x) => x.inicio < v.inicio && x.estado !== "REGISTRADA" && x.inicio <= HOY_DESEMPENO)
  if (anterior) return `Primero registre la ${anterior.nombre}.`
  return null
}

const puedeEditar = (e: EvaluacionMock, v: ValoracionMock, f: FuncionEvaluacion) => f === "EVALUADOR" && e.estado === "EN_SEGUIMIENTO" && v.estado === "BORRADOR"

function filaValoracion(e: EvaluacionMock, v: ValoracionMock, f: FuncionEvaluacion): ValoracionRow {
  const calc = calculoDe(e, v)
  const protocolo = competenciasDe(e)
  const motivo = motivoNoRegistra(e, v, f)
  return {
    id: v.id,
    nombre: v.nombre,
    tipo: v.tipo,
    peso: v.peso,
    estado: v.estado,
    inicio: v.inicio,
    fin: v.fin,
    registrada_el: v.registradaEl,
    competencias: v.competencias.map((c) => {
      const comp = protocolo.find((x) => x.id === c.competenciaId)
      return {
        id: c.competenciaId,
        nombre: comp?.nombre ?? "",
        tipo: comp?.tipo ?? "FUNCIONAL",
        area_gestion: comp?.area_gestion ?? null,
        peso_relativo: comp?.peso ?? 1,
        puntaje: c.puntaje,
        sustento: c.sustento,
        evidencias: evidenciasAsociadas(e, c.evidencias),
        nivel: nivelDe(c.puntaje),
      }
    }),
    promedio_funcional: calc.promedioFuncional,
    promedio_comportamental: calc.promedioComportamental,
    calificacion: calc.calificacion,
    nivel: nivelDe(calc.calificacion),
    observaciones_generales: v.observaciones,
    puede_editar: SN(puedeEditar(e, v, f)),
    puede_registrar: SN(motivo == null),
    motivo_no_registra: motivo,
    base_preliminar: v.base ? { autor: v.base.autor, copiada_el: v.base.copiadaEl } : null,
  }
}

function valoracionPorId(id: number) {
  for (const e of evaluacionesDb) {
    const v = e.valoraciones?.find((x) => x.id === id)
    if (v) return { e, v }
  }
  return null
}

/** Valida y convierte las competencias escritas (borrador de la valoración o preliminar). */
function competenciasEscritas(e: EvaluacionMock, cuerpo: CompetenciaBorradorBody[] | undefined): CompetenciaEscritaMock[] | string {
  const propias = competenciasDe(e)
  const carpeta = new Set(fichaDe(e).evidencias.filter((x) => !x.retirada).map((x) => x.id))
  const lista = cuerpo ?? []
  if (lista.some((c) => !propias.some((p) => p.id === c.FK_COMPETENCIA))) return "Hay competencias que no son del protocolo de esta evaluación."
  for (const c of lista) {
    const nombre = nombreCompetencia(e, c.FK_COMPETENCIA)
    if (c.PUNTAJE != null && !puntajeValido(c.PUNTAJE)) return `El puntaje de ${nombre} va de 1 a 100.`
    if ((c.SUSTENTO ?? "").trim().length > SUSTENTO_MAX) return `El sustento de ${nombre} admite hasta ${SUSTENTO_MAX} caracteres.`
    if ((c.EVIDENCIAS ?? []).some((id) => !carpeta.has(id))) return `Las evidencias de ${nombre} deben ser de la carpeta de la evaluación.`
  }
  // Las competencias que no llegan quedan vacías: el borrador siempre trae todas las del protocolo.
  return propias.map((p) => {
    const c = lista.find((x) => x.FK_COMPETENCIA === p.id)
    return { competenciaId: p.id, puntaje: c?.PUNTAJE ?? null, sustento: (c?.SUSTENTO ?? "").trim(), evidencias: c?.EVIDENCIAS ?? [] }
  })
}

const faltantes = (e: EvaluacionMock, competencias: CompetenciaEscritaMock[]) =>
  competenciasIncompletas(competencias.map((c) => ({ nombre: nombreCompetencia(e, c.competenciaId), puntaje: c.puntaje, sustento: c.sustento })))

// --- Preliminar (§4.7) ------------------------------------------------------------------------------------

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const finalRegistrada = (e: EvaluacionMock) => valoracionesDe(e).some((v) => v.tipo === "VALORACION_FINAL" && v.estado === "REGISTRADA")
/** Borrador del evaluador al que se copiaría la preliminar: el primero sin registrar cuya etapa ya empezó (o el último). */
const destinoPreliminar = (e: EvaluacionMock) => {
  const borradores = valoracionesDe(e).filter((v) => v.estado === "BORRADOR")
  return borradores.find((v) => v.inicio <= HOY_DESEMPENO && !valoracionesDe(e).some((x) => x.inicio < v.inicio && x.estado !== "REGISTRADA")) ?? null
}

function competenciasPreliminar(e: EvaluacionMock, escritas: CompetenciaEscritaMock[] | null): CompetenciaPreliminarRow[] {
  return competenciasDe(e).map((p) => {
    const c = escritas?.find((x) => x.competenciaId === p.id)
    return {
      id: p.id,
      nombre: p.nombre,
      tipo: p.tipo,
      area_gestion: p.area_gestion,
      puntaje_sugerido: c?.puntaje ?? null,
      sustento: c?.sustento ?? "",
      evidencias: evidenciasAsociadas(e, c?.evidencias ?? []),
    }
  })
}

function filaPreliminar(e: EvaluacionMock, f: FuncionEvaluacion): PreliminarRow {
  const p = e.preliminar ?? null
  if (f === "APOYO") {
    const editable = e.estado === "EN_SEGUIMIENTO" && !finalRegistrada(e)
    const escrito = Boolean(p?.borrador.some((c) => c.puntaje != null || c.sustento || c.evidencias.length))
    const sinEnviar = Boolean(p?.enviada) && !igual(p?.borrador, p?.enviada?.competencias)
    return {
      estado: p?.enviada && !sinEnviar ? "ENVIADA" : escrito ? "BORRADOR" : null,
      autor: p?.autor ?? persona(),
      enviada_el: p?.enviada?.el ?? null,
      cambios_sin_enviar: SN(sinEnviar),
      competencias: competenciasPreliminar(e, p?.borrador ?? null),
      puede_editar: SN(editable),
      puede_enviar: SN(editable),
      puede_usar_como_base: "N",
      fk_valoracion_destino: null,
      motivo_no_usa: null,
    }
  }
  // Evaluador: solo lo enviado (el borrador del apoyo no le llega).
  const destino = destinoPreliminar(e)
  const motivo = !p?.enviada
    ? "El apoyo aún no ha enviado una valoración preliminar."
    : e.estado !== "EN_SEGUIMIENTO" || !destino
      ? "No hay una valoración en borrador a la cual copiarla."
      : null
  return {
    estado: p?.enviada ? "ENVIADA" : null,
    autor: p?.enviada ? p.autor : null,
    enviada_el: p?.enviada?.el ?? null,
    cambios_sin_enviar: "N",
    competencias: p?.enviada ? competenciasPreliminar(e, p.enviada.competencias) : [],
    puede_editar: "N",
    puede_enviar: "N",
    puede_usar_como_base: SN(motivo == null),
    fk_valoracion_destino: destino?.id ?? null,
    motivo_no_usa: motivo,
  }
}

// --- Notificación (§4.8) ----------------------------------------------------------------------------------

const ultimaNotificacion = (e: EvaluacionMock): NotificacionMock | null => e.notificaciones?.at(-1) ?? null

function motivoNoNotifica(e: EvaluacionMock, f: FuncionEvaluacion): string | null {
  if (f !== "EVALUADOR") return "Notifica el evaluador."
  if (e.estado !== "VALORADA") return DESDE_NOTIFICADA.includes(e.estado) ? "La evaluación ya está notificada." : "Se notifica después de registrar la valoración final."
  if (e.conSolicitud) return "Hay una solicitud sobre el evaluador sin decidir: se notifica cuando se decida."
  return null
}

function filaNotificacion(e: EvaluacionMock, f: FuncionEvaluacion, fijacion: string | null): NotificacionRow {
  const n = ultimaNotificacion(e)
  const autorizacion = e.autorizacionElectronica
  const notificadaEl = DESDE_NOTIFICADA.includes(e.estado) ? e.fechas.notificada : null
  const motivo = motivoNoNotifica(e, f)
  return {
    electronica_autorizada: SN(Boolean(autorizacion?.autoriza)),
    autorizada_el: autorizacion?.autoriza ? autorizacion.autorizadaEl : null,
    correo: autorizacion?.autoriza ? autorizacion.correo : null,
    dias_fijacion_edicto: parametrosDb.dias_fijacion_edicto,
    dias_abrir_electronica: parametrosDb.dias_abrir_notificacion_electronica,
    registrada: n
      ? {
          id: n.id,
          tipo: n.tipo,
          registrada_el: n.registradaEl,
          fecha_hora: n.fechaHora,
          lugar: n.lugar,
          asistio: n.asistio == null ? null : SN(n.asistio),
          fijacion: n.fijacion,
          desfijacion: n.desfijacion,
          enviada_el: n.enviadaEl,
          correo: n.correo,
          abierta_el: n.abiertaEl,
        }
      : null,
    notificada_el: notificadaEl,
    recurso_hasta: notificadaEl ? sumarDiasHabiles(notificadaEl, parametrosDb.plazo_interponer_recursos) : null,
    protocolo_firmado: e.protocoloFirmado ? { id: null, nombre: e.protocoloFirmado } : null,
    puede_notificar: SN(motivo == null),
    motivo_no_notifica: motivo,
    // «Se registra después de la fecha de la citación.» (D.2.FIC.7).
    puede_registrar_asistencia: SN(
      f === "EVALUADOR" && e.estado === "VALORADA" && n?.tipo === "PERSONAL" && n.asistio == null && (n.fechaHora ?? "9999").slice(0, 10) <= HOY_DESEMPENO,
    ),
    puede_cargar_protocolo: SN(f === "EVALUADOR" && ["VALORADA", "NOTIFICADA", "EN_RECURSO"].includes(e.estado)),
    desfijacion: fijacion ? sumarDiasHabiles(fijacion, parametrosDb.dias_fijacion_edicto) : null,
  }
}

const notificacionPorId = (id: number) => {
  for (const e of evaluacionesDb) {
    const n = e.notificaciones?.find((x) => x.id === id)
    if (n) return { e, n }
  }
  return null
}

const FECHA_HORA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/
const FECHA = /^\d{4}-\d{2}-\d{2}$/

// --- Plan de desarrollo (§4.9) ----------------------------------------------------------------------------

const planCerrado = (e: EvaluacionMock) => Boolean(planDe(e).cerradoEl)
const fechaMinimaPlan = (e: EvaluacionMock) => (DESDE_NOTIFICADA.includes(e.estado) && e.fechas.notificada ? e.fechas.notificada : HOY_DESEMPENO)

function filaAccion(e: EvaluacionMock, a: ReturnType<typeof planDe>["acciones"][number], f: FuncionEvaluacion): AccionPlanRow {
  const abierto = !planCerrado(e) && DESDE_NOTIFICADA.includes(e.estado)
  return {
    id: a.id,
    fk_competencia: a.competenciaId,
    competencia: a.competencia,
    accion: a.accion,
    responsable: a.responsable,
    fecha_limite: a.fechaLimite,
    concertacion: a.concertacion,
    estado: a.estado,
    observaciones: a.observaciones,
    creada: a.creada,
    avances: a.avances,
    // El evaluador en toda acción concertada; el evaluado en las que tiene a su cargo (D.2.FIC.18 y 18a).
    puede_registrar_avance: SN(abierto && a.concertacion === "CONCERTADO" && (f === "EVALUADOR" || (f === "EVALUADO" && a.responsable === e.funcionario.nombre))),
    puede_decidir: SN(!planCerrado(e) && f === "EVALUADO" && a.concertacion === "EN_CONCERTACION"),
    puede_reproponer: SN(!planCerrado(e) && f === "EVALUADOR" && a.concertacion === "DEVUELTO"),
  }
}

function filaPlan(e: EvaluacionMock, f: FuncionEvaluacion): PlanRow {
  const plan = planDe(e)
  const valorada = DESDE_VALORADA.includes(e.estado)
  const cerrado = planCerrado(e)
  // «Obligatorio con un No satisfactorio» revela el nivel: solo al evaluador y, desde Notificada, al evaluado (Regla 3).
  const veNivel = f === "EVALUADOR" ? valorada : DESDE_NOTIFICADA.includes(e.estado)
  const obligatorio = veNivel && valoracionesDe(e).every((v) => v.estado === "REGISTRADA") && resultadoDe(e).nivel === "NO_SATISFACTORIO"
  const motivo = f !== "EVALUADOR"
    ? "El plan lo cierra el evaluador."
    : cerrado
      ? "El plan ya está cerrado."
      : !plan.acciones.length
        ? "El plan aún no tiene acciones."
        : !puedeCerrarPlan(plan.acciones)
          ? "Se cierra cuando toda acción esté Cumplida o No cumplida."
          : null
  return {
    estado: estadoPlan(plan.acciones, cerrado),
    obligatorio: SN(obligatorio),
    fecha_minima: fechaMinimaPlan(e),
    acciones: plan.acciones.map((a) => filaAccion(e, a, f)),
    puede_proponer: SN(f === "EVALUADOR" && DESDE_NOTIFICADA.includes(e.estado) && !cerrado),
    puede_cerrar: SN(motivo == null),
    motivo_no_cierra: motivo,
  }
}

const accionPorId = (id: number) => {
  for (const e of evaluacionesDb) {
    const a = e.plan?.acciones.find((x) => x.id === id)
    if (a) return { e, a }
  }
  return null
}

/** Contrato: docs/evaluacion-desempeno/contrato-back.md, §4.6 a §4.9. */
export const evaluacionDesempenoValoracionHandlers = [
  // --- Valoración (D.2.FIC.5, 5a, 5b, 6, 6a y 15) -----------------------------------------------------------
  http.get(`${BASE}/evaluaciones/:id/valoraciones`, async ({ params }) => {
    await delay(150)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    if (f === "EVALUADO") {
      // El evaluado ve su valoración desde que está Notificada (Regla 18); antes, nada.
      if (!DESDE_NOTIFICADA.includes(e.estado)) return rows<ValoracionesRow>([{ valoraciones: [], calificacion_final: null, nivel: null, reservada: "S" }])
      const final = resultadoDe(e)
      return rows<ValoracionesRow>([
        { valoraciones: valoracionesDe(e).filter((v) => v.estado === "REGISTRADA").map((v) => filaValoracion(e, v, f)), calificacion_final: final.calificacionFinal, nivel: final.nivel, reservada: "N" },
      ])
    }
    if (f !== "EVALUADOR") return error("La valoración solo la ven el evaluador y el evaluado.", 403)
    const final = resultadoDe(e)
    return rows<ValoracionesRow>([
      { valoraciones: valoracionesDe(e).map((v) => filaValoracion(e, v, f)), calificacion_final: final.calificacionFinal, nivel: final.nivel, reservada: "N" },
    ])
  }),

  http.put(`${BASE}/valoraciones/:id/borrador`, async ({ params, request }) => {
    await delay(250)
    const hallada = valoracionPorId(Number(params.id))
    if (!hallada) return error("Valoración no encontrada.", 404)
    const r = conFuncion(hallada.e.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    const v = hallada.v
    if (f !== "EVALUADOR") return error("La valoración la escribe el evaluador.", 403)
    if (!puedeEditar(e, v, f)) return error(v.estado === "REGISTRADA" ? "La valoración ya está registrada: no se modifica (Regla 17)." : "La evaluación ya no está En seguimiento.", 409)
    const b = (await request.json()) as { COMPETENCIAS?: CompetenciaBorradorBody[]; OBSERVACIONES_GENERALES?: string | null }
    const competencias = competenciasEscritas(e, b.COMPETENCIAS)
    if (typeof competencias === "string") return error(competencias)
    const malo = largo(b.OBSERVACIONES_GENERALES, "Las observaciones generales", 0, OBSERVACIONES_GENERALES_MAX, false)
    if (malo) return error(malo)
    // Guardar después de usar la preliminar como base confirma la copia: ya no se deshace.
    Object.assign(v, { competencias, observaciones: b.OBSERVACIONES_GENERALES?.trim() || null, base: null })
    return rows([{ id: v.id }])
  }),

  http.post(`${BASE}/valoraciones/:id/registrar`, async ({ params }) => {
    await delay(300)
    const hallada = valoracionPorId(Number(params.id))
    if (!hallada) return error("Valoración no encontrada.", 404)
    const r = conFuncion(hallada.e.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    const v = hallada.v
    const motivo = motivoNoRegistra(e, v, f)
    if (motivo) return error(motivo, f === "EVALUADOR" ? 409 : 403)
    const incompletas = faltantes(e, v.competencias)
    if (incompletas.length) return error(`Cada competencia necesita puntaje (1 a 100) y sustento (20 a 1000 caracteres). Falta en: ${incompletas.join(", ")}.`)
    Object.assign(v, { estado: "REGISTRADA", registradaEl: HOY_DESEMPENO, base: null })
    let aviso = false
    let nivel: ReturnType<typeof nivelDe> = null
    const anio = cicloDe(e)?.anio ?? 0
    if (v.tipo === "VALORACION_FINAL") {
      // La final pasa la evaluación a Valorada; una intermedia la deja En seguimiento.
      e.estado = "VALORADA"
      e.fechas.valorada = HOY_DESEMPENO
      nivel = resultadoDe(e).nivel
      aviso = esSegundaNoSatisfactoria(nivel, nivelAnterior(e))
    }
    return rows<RegistroValoracionRow>([
      { id: v.id, estado_evaluacion: e.estado, nivel, aviso_consecutiva: SN(aviso), ciclos_consecutivos: aviso ? [anio - 1, anio] : [] },
    ])
  }),

  http.post(`${BASE}/valoraciones/:id/usar-preliminar`, async ({ params }) => {
    await delay(250)
    const hallada = valoracionPorId(Number(params.id))
    if (!hallada) return error("Valoración no encontrada.", 404)
    const r = conFuncion(hallada.e.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    const v = hallada.v
    if (f !== "EVALUADOR") return error("La preliminar la usa como base el evaluador.", 403)
    const enviada = e.preliminar?.enviada
    if (!enviada) return error("El apoyo aún no ha enviado una valoración preliminar.", 409)
    if (!puedeEditar(e, v, f)) return error("Esa valoración ya no está en borrador.", 409)
    // Reemplaza el borrador (puntajes, sustentos y evidencias) y guarda el anterior para Deshacer.
    v.base = { autor: e.preliminar!.autor, copiadaEl: HOY_DESEMPENO, anterior: structuredClone({ competencias: v.competencias, observaciones: v.observaciones }) }
    v.competencias = v.competencias.map((c) => {
      const s = enviada.competencias.find((x) => x.competenciaId === c.competenciaId)
      return s ? structuredClone(s) : c
    })
    return rows([{ id: v.id, autor: e.preliminar!.autor }])
  }),

  http.post(`${BASE}/valoraciones/:id/deshacer-base`, async ({ params }) => {
    await delay(200)
    const hallada = valoracionPorId(Number(params.id))
    if (!hallada) return error("Valoración no encontrada.", 404)
    const r = conFuncion(hallada.e.id)
    if ("respuesta" in r) return r.respuesta
    if (r.f !== "EVALUADOR") return error("Solo el evaluador deshace la copia.", 403)
    const v = hallada.v
    if (!v.base || v.estado !== "BORRADOR") return error("Ya no hay una copia de la preliminar que deshacer.", 409)
    Object.assign(v, { competencias: v.base.anterior.competencias, observaciones: v.base.anterior.observaciones, base: null })
    return rows([{ id: v.id }])
  }),

  // --- Valoración preliminar (D.2.FIC.20 a 20d) --------------------------------------------------------------
  http.get(`${BASE}/evaluaciones/:id/valoracion-preliminar`, async ({ params }) => {
    await delay(150)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    if (e.tipoEvaluado === "RECTOR") return error("La valoración preliminar no aplica a rectores.", 404)
    if (f !== "APOYO" && f !== "EVALUADOR") return error("La valoración preliminar la ven el apoyo y el evaluador.", 403)
    return rows([filaPreliminar(e, f)])
  }),

  http.put(`${BASE}/evaluaciones/:id/valoracion-preliminar`, async ({ params, request }) => {
    await delay(250)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    if (f !== "APOYO" || e.tipoEvaluado === "RECTOR") return error("La valoración preliminar la escribe el apoyo del evaluador.", 403)
    if (filaPreliminar(e, f).puede_editar !== "S") return error("La evaluadora ya registró la valoración final: la preliminar no se corrige.", 409)
    const b = (await request.json()) as { COMPETENCIAS?: CompetenciaBorradorBody[] }
    const competencias = competenciasEscritas(e, b.COMPETENCIAS)
    if (typeof competencias === "string") return error(competencias)
    e.preliminar = { autor: persona(), borrador: competencias, enviada: e.preliminar?.enviada ?? null }
    return rows([{ id: e.id }])
  }),

  http.post(`${BASE}/evaluaciones/:id/valoracion-preliminar/enviar`, async ({ params }) => {
    await delay(250)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    if (f !== "APOYO" || e.tipoEvaluado === "RECTOR") return error("La valoración preliminar la envía el apoyo del evaluador.", 403)
    if (filaPreliminar(e, f).puede_enviar !== "S") return error("La evaluadora ya registró la valoración final: la preliminar no se envía.", 409)
    const borrador = e.preliminar?.borrador
    const incompletas = borrador ? faltantes(e, borrador) : competenciasDe(e).map((c) => c.nombre)
    if (incompletas.length) return error(`Cada competencia necesita puntaje sugerido (1 a 100) y sustento (20 a 1000 caracteres). Falta en: ${incompletas.join(", ")}.`)
    // Avisa al evaluador sin puntajes (Regla 3); queda en la Bitácora sin puntajes.
    e.preliminar!.enviada = { competencias: structuredClone(borrador!), el: HOY_DESEMPENO }
    return rows([{ id: e.id }])
  }),

  // --- Notificación (D.2.FIC.7 a 7b y 16 a 16b) --------------------------------------------------------------
  http.get(`${BASE}/evaluaciones/:id/notificacion`, async ({ params, request }) => {
    await delay(150)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    if (f === "APOYO") return error("La notificación la ven el evaluador, el superior y el evaluado.", 403)
    if (!DESDE_VALORADA.includes(e.estado)) return error("La notificación se hace después de registrar la valoración final.", 409)
    const fijacion = new URL(request.url).searchParams.get("FIJACION")
    if (fijacion && !FECHA.test(fijacion)) return error("La fecha de fijación no es válida.")
    return rows([filaNotificacion(e, f, fijacion)])
  }),

  http.post(`${BASE}/evaluaciones/:id/notificacion`, async ({ params, request }) => {
    await delay(300)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    const motivo = motivoNoNotifica(e, f)
    if (motivo) return error(motivo, f === "EVALUADOR" ? 409 : 403)
    const b = (await request.json()) as { TIPO?: TipoNotificacion; FECHA_HORA?: string; LUGAR?: string; FIJACION?: string }
    const valorada = e.fechas.valorada ?? "0000-00-00"
    const base: NotificacionMock = {
      id: nuevoIdNotificacion(),
      tipo: b.TIPO as TipoNotificacion,
      registradaEl: HOY_DESEMPENO,
      fechaHora: null,
      lugar: null,
      asistio: null,
      fijacion: null,
      desfijacion: null,
      enviadaEl: null,
      correo: null,
      abiertaEl: null,
    }
    if (b.TIPO === "PERSONAL") {
      if (!b.FECHA_HORA || !FECHA_HORA.test(b.FECHA_HORA)) return error("La fecha y hora de la citación es obligatoria.")
      if (b.FECHA_HORA.slice(0, 10) < valorada) return error("La citación va después de registrar la valoración final.")
      const malo = largo(b.LUGAR, "El lugar", LUGAR_MIN, LUGAR_MAX)
      if (malo) return error(malo)
      Object.assign(base, { fechaHora: b.FECHA_HORA, lugar: b.LUGAR!.trim() })
    } else if (b.TIPO === "EDICTO") {
      if (!b.FIJACION || !FECHA.test(b.FIJACION)) return error("La fecha de fijación del edicto es obligatoria.")
      if (b.FIJACION < valorada) return error("El edicto se fija después de registrar la valoración final.")
      Object.assign(base, { fijacion: b.FIJACION, desfijacion: sumarDiasHabiles(b.FIJACION, parametrosDb.dias_fijacion_edicto) })
    } else if (b.TIPO === "ELECTRONICA") {
      if (!e.autorizacionElectronica?.autoriza) return error("El evaluado no autorizó la notificación electrónica.", 409)
      // El correo lleva un enlace, sin calificaciones; queda Notificada cuando el evaluado lo abre.
      Object.assign(base, { enviadaEl: `${HOY_DESEMPENO}T10:00`, correo: e.autorizacionElectronica.correo })
    } else {
      return error("Elija el tipo de notificación.")
    }
    ;(e.notificaciones ??= []).push(base)
    return rows([{ id: base.id }])
  }),

  http.put(`${BASE}/notificaciones/:id/asistio`, async ({ params, request }) => {
    await delay(250)
    const hallada = notificacionPorId(Number(params.id))
    if (!hallada) return error("Notificación no encontrada.", 404)
    const r = conFuncion(hallada.e.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    if (ultimaNotificacion(e)?.id !== hallada.n.id || filaNotificacion(e, f, null).puede_registrar_asistencia !== "S") {
      return error(f !== "EVALUADOR" ? "La asistencia la registra el evaluador." : "Se registra después de la fecha de la citación, una sola vez.", f === "EVALUADOR" ? 409 : 403)
    }
    const b = (await request.json()) as { ASISTIO?: "S" | "N" }
    if (b.ASISTIO !== "S" && b.ASISTIO !== "N") return error("Indique si asistió.")
    hallada.n.asistio = b.ASISTIO === "S"
    if (hallada.n.asistio) {
      e.estado = "NOTIFICADA"
      e.fechas.notificada = hallada.n.fechaHora!.slice(0, 10)
    }
    return rows([{ id: hallada.n.id }])
  }),

  // JSON: ARCHIVO = id de un PDF de 10 MB subido antes con POST /soporte.
  http.post(`${BASE}/evaluaciones/:id/protocolo-firmado`, async ({ params, request }) => {
    await delay(300)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    if (filaNotificacion(e, f, null).puede_cargar_protocolo !== "S") return error("El protocolo firmado lo carga el evaluador, después de la valoración final.", 403)
    const b = (await request.json()) as { ARCHIVO?: unknown }
    const subido = soportesDe(b.ARCHIVO == null ? [] : [b.ARCHIVO], 1, 1, "Adjunte el protocolo firmado.")
    if ("error" in subido) return error(subido.error)
    const [archivo] = subido.archivos
    if (!/\.pdf$/i.test(archivo.nombre)) return error(`${archivo.nombre} no es un PDF.`)
    e.protocoloFirmado = archivo.nombre
    return rows([{ id: e.id }])
  }),

  // --- Plan de desarrollo (D.2.FIC.8, 8a y 17 a 19; D.6.MIE.10a y 13) -----------------------------------------
  http.get(`${BASE}/evaluaciones/:id/plan`, async ({ params }) => {
    await delay(150)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    if (r.f !== "EVALUADOR" && r.f !== "EVALUADO") return error("El plan de desarrollo lo ven el evaluador y el evaluado.", 403)
    return rows([filaPlan(r.e, r.f)])
  }),

  http.post(`${BASE}/evaluaciones/:id/plan/acciones`, async ({ params, request }) => {
    await delay(250)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    if (filaPlan(e, f).puede_proponer !== "S") return error(f !== "EVALUADOR" ? "Las acciones las propone el evaluador." : "El plan no admite acciones nuevas.", f === "EVALUADOR" ? 409 : 403)
    const b = (await request.json()) as { FK_COMPETENCIA?: number; ACCION?: string; RESPONSABLE?: string; FECHA_LIMITE?: string }
    const comp = competenciasDe(e).find((c) => c.id === b.FK_COMPETENCIA)
    if (!comp) return error("Elija una competencia del protocolo que aplique al tipo de evaluado.")
    const malo = largo(b.ACCION, "La acción", ACCION_MIN, ACCION_MAX) ?? largo(b.RESPONSABLE, "El responsable", RESPONSABLE_MIN, RESPONSABLE_MAX)
    if (malo) return error(malo)
    if (!b.FECHA_LIMITE || !FECHA.test(b.FECHA_LIMITE) || b.FECHA_LIMITE <= fechaMinimaPlan(e)) return error("La fecha límite va después de la notificación.")
    const nueva = {
      id: nuevoIdAccion(),
      competenciaId: comp.id,
      competencia: comp.nombre,
      accion: b.ACCION!.trim(),
      responsable: b.RESPONSABLE!.trim(),
      fechaLimite: b.FECHA_LIMITE,
      concertacion: "EN_CONCERTACION" as const,
      estado: "PENDIENTE" as const,
      observaciones: null,
      creada: HOY_DESEMPENO,
      avances: [],
    }
    planDe(e).acciones.push(nueva)
    return rows([{ id: nueva.id }])
  }),

  http.put(`${BASE}/acciones/:id`, async ({ params, request }) => {
    await delay(250)
    const hallada = accionPorId(Number(params.id))
    if (!hallada) return error("Acción no encontrada.", 404)
    const r = conFuncion(hallada.e.id)
    if ("respuesta" in r) return r.respuesta
    if (filaAccion(r.e, hallada.a, r.f).puede_reproponer !== "S") return error("Solo se vuelve a proponer una acción Devuelta, con el plan abierto.", 409)
    const b = (await request.json()) as { FK_COMPETENCIA?: number; ACCION?: string; RESPONSABLE?: string; FECHA_LIMITE?: string }
    const comp = competenciasDe(r.e).find((c) => c.id === b.FK_COMPETENCIA)
    if (!comp) return error("Elija una competencia del protocolo que aplique al tipo de evaluado.")
    const malo = largo(b.ACCION, "La acción", ACCION_MIN, ACCION_MAX) ?? largo(b.RESPONSABLE, "El responsable", RESPONSABLE_MIN, RESPONSABLE_MAX)
    if (malo) return error(malo)
    if (!b.FECHA_LIMITE || !FECHA.test(b.FECHA_LIMITE) || b.FECHA_LIMITE <= fechaMinimaPlan(r.e)) return error("La fecha límite va después de la notificación.")
    Object.assign(hallada.a, {
      competenciaId: comp.id,
      competencia: comp.nombre,
      accion: b.ACCION!.trim(),
      responsable: b.RESPONSABLE!.trim(),
      fechaLimite: b.FECHA_LIMITE,
      concertacion: "EN_CONCERTACION",
    })
    return rows([{ id: hallada.a.id }])
  }),

  http.put(`${BASE}/acciones/:id/decision`, async ({ params, request }) => {
    await delay(250)
    const hallada = accionPorId(Number(params.id))
    if (!hallada) return error("Acción no encontrada.", 404)
    const r = conFuncion(hallada.e.id)
    if ("respuesta" in r) return r.respuesta
    if (filaAccion(r.e, hallada.a, r.f).puede_decidir !== "S") return error("Decide la acción el evaluado, mientras está En concertación.", 409)
    const b = (await request.json()) as { DECISION?: "ACEPTAR" | "DEVOLVER"; OBSERVACIONES?: string | null }
    if (b.DECISION !== "ACEPTAR" && b.DECISION !== "DEVOLVER") return error("Elija la decisión.")
    if (b.DECISION === "DEVOLVER") {
      const malo = largo(b.OBSERVACIONES, "Las observaciones", OBSERVACIONES_ACCION_MIN, OBSERVACIONES_ACCION_MAX)
      if (malo) return error(malo)
    }
    Object.assign(hallada.a, { concertacion: b.DECISION === "ACEPTAR" ? "CONCERTADO" : "DEVUELTO", observaciones: b.DECISION === "DEVOLVER" ? b.OBSERVACIONES!.trim() : null })
    return rows([{ id: hallada.a.id }])
  }),

  http.post(`${BASE}/acciones/:id/avances`, async ({ params, request }) => {
    await delay(250)
    const hallada = accionPorId(Number(params.id))
    if (!hallada) return error("Acción no encontrada.", 404)
    const r = conFuncion(hallada.e.id)
    if ("respuesta" in r) return r.respuesta
    const { e, f } = r
    const a = hallada.a
    if (filaAccion(e, a, f).puede_registrar_avance !== "S") {
      return error(planCerrado(e) ? "El plan está cerrado: no se registran más avances." : "Registran avances el evaluador y, en sus acciones, el evaluado, sobre acciones concertadas.", 409)
    }
    const b = (await request.json()) as { FECHA?: string; ESTADO?: EstadoAccionPlan; AVANCE?: string }
    if (!b.FECHA || !FECHA.test(b.FECHA) || b.FECHA < a.creada || b.FECHA > HOY_DESEMPENO) return error("La fecha va desde la creación de la acción hasta hoy.")
    if (!LISTAS_DESEMPENO.ED_ESTADO_ACCION.some(([v]) => v === b.ESTADO)) return error("Elija el estado de la acción.")
    const malo = largo(b.AVANCE, "El avance", AVANCE_MIN, AVANCE_MAX)
    if (malo) return error(malo)
    a.avances.push({ fecha: b.FECHA, estado: b.ESTADO!, avance: b.AVANCE!.trim(), por: { nombre: persona(), funcion: f } })
    a.estado = b.ESTADO!
    return rows([{ id: a.id }])
  }),

  http.put(`${BASE}/evaluaciones/:id/plan/cerrar`, async ({ params }) => {
    await delay(250)
    const r = conFuncion(params.id)
    if ("respuesta" in r) return r.respuesta
    const fila = filaPlan(r.e, r.f)
    if (fila.puede_cerrar !== "S") return error(fila.motivo_no_cierra ?? "El plan no se puede cerrar.", r.f === "EVALUADOR" ? 409 : 403)
    planDe(r.e).cerradoEl = HOY_DESEMPENO
    return rows([{ id: r.e.id }])
  }),
]
