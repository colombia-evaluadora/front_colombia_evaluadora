import { delay, http } from "msw"
import { soportesDe } from "@/mocks/db/evaluacion-desempeno/soportes"

import type {
  EvaluacionImpedimentoRow,
  RecursoDetalleRow,
  RecursoRow,
  ResultadoResolucionRow,
  SolicitudDetalleRow,
  SolicitudRow,
  SustitutoRow,
  ValoracionRecursoRow,
  VersionValoracionRow,
} from "@/features/evaluacion-desempeno/api/rows"
import type { EstadoEvaluacion, FuncionRecurso } from "@/features/evaluacion-desempeno/api/types"
import {
  CAUSAL_SOLICITUD_MAX,
  EXTENSIONES_SOPORTE_SOLICITUD,
  MAX_SOPORTES_SOLICITUD,
  problemaSoporte,
} from "@/features/evaluacion-desempeno/lib/mi-evaluacion"
import {
  MAX_VALORACIONES_AJUSTE,
  MOTIVACION_RECURSO_MAX,
  MOTIVACION_SOLICITUD_MAX,
  plazoVencido,
  problemaDecisionSolicitud,
  problemasAjuste,
  type ValoracionAjuste,
} from "@/features/evaluacion-desempeno/lib/recursos"
import { calificacionFinal, nivelDe } from "@/features/evaluacion-desempeno/lib/valoracion"
import { evaluacionesDb, type EvaluacionMock } from "@/mocks/db/evaluacion-desempeno/evaluaciones"
import { competenciasDe } from "@/mocks/db/evaluacion-desempeno/ficha"
import {
  decidirSolicitud,
  presentarSolicitud,
  resolverRecurso,
  solicitudesDe,
  versionesDe,
  type AjusteMock,
  type RecursoMock,
  type SolicitudMock,
} from "@/mocks/db/evaluacion-desempeno/recursos"
import { calculoDe, valoracionesDe, type ValoracionMock } from "@/mocks/db/evaluacion-desempeno/valoracion"
import { HOY_DESEMPENO } from "@/mocks/handlers/evaluacion-desempeno"
import {
  candidatosEvaluador,
  cicloDe,
  error,
  esAdmTerritorial,
  largo,
  paginar,
  persona,
  rows,
  sinTildes,
  SN,
  superiorDe,
} from "@/mocks/handlers/evaluacion-desempeno-evaluaciones"

/**
 * Recursos y solicitudes sobre el evaluador (D.3; contrato §5). Lo que cada persona ve sale de su función en la
 * evaluación (Regla 10), resuelta con la persona de «Ver como»:
 *
 * - Recursos: el evaluador ve los de sus evaluaciones y resuelve las reposiciones; el superior jerárquico ve los de su
 *   designación y resuelve las apelaciones; el Administrador territorial los ve todos, solo en consulta; el evaluado,
 *   los suyos. La marca «Plazo vencido» la ven el evaluador, el superior y el Administrador territorial.
 * - Solicitudes: el superior jerárquico ve y decide las de su designación; el evaluador ve las que lo involucran
 *   (sin la columna Evaluador) y presenta impedimentos; el Administrador territorial las ve todas; el evaluado, las
 *   suyas.
 *
 * Reserva (Regla 3): ninguna lista lleva calificaciones. En el detalle de un recurso, las valoraciones para ajustar
 * llegan solo a quien puede resolverlo, y las versiones de la valoración, solo a quien lo resolvió y al evaluado.
 */
const BASE = "*/api/eval-col/evaluacion-desempeno"

/** Hora local `HH:mm` (la fecha la fija HOY_DESEMPENO). */
const ahora = () => `${HOY_DESEMPENO}T${new Date().toTimeString().slice(0, 5)}`

/** Estados en que procede una solicitud sobre el evaluador (los mismos de la recusación de Mi evaluación). */
const CON_EVALUADOR_ACTIVO: EstadoEvaluacion[] = ["EN_SEGUIMIENTO", "VALORADA", "NOTIFICADA"]

const ETIQUETA_FUNCION = { EVALUADOR: "evaluador", SUPERIOR: "superior jerárquico" } as const

// --- Recursos -------------------------------------------------------------------------------------------------

/** Función de quien consulta en un recurso; también quien lo resolvió, aunque ya no sea el evaluador. */
function funcionEnRecurso(e: EvaluacionMock, r: RecursoMock): FuncionRecurso | null {
  const yo = persona()
  if (esAdmTerritorial()) return "TERRITORIAL"
  if (e.evaluador?.nombre === yo) return "EVALUADOR"
  if (superiorDe(e) === yo) return "SUPERIOR"
  if (r.resolucion?.por.nombre === yo) return r.resolucion.por.funcion === "SUPERIOR" ? "SUPERIOR" : "EVALUADOR"
  if (e.funcionario.nombre === yo) return "EVALUADO"
  return null
}

const puedeResolver = (r: RecursoMock, f: FuncionRecurso | null) =>
  r.estado === "PRESENTADO" && ((r.resuelve === "EVALUADOR" && f === "EVALUADOR") || (r.resuelve === "SUPERIOR" && f === "SUPERIOR"))

function motivoNoResuelve(r: RecursoMock, f: FuncionRecurso | null): string | null {
  if (puedeResolver(r, f)) return null
  if (r.estado === "RESUELTO") return "El recurso ya está resuelto."
  if (f === "TERRITORIAL") return "El Administrador territorial consulta los recursos: los resuelven el evaluador y el superior jerárquico."
  if (f === "EVALUADO") return "La reposición la resuelve el evaluador y la apelación, el superior jerárquico."
  return r.resuelve === "SUPERIOR" ? "La apelación la resuelve el superior jerárquico." : "La reposición la resuelve el evaluador."
}

/** Calificaciones en el detalle (Regla 3): quien lo resolvió y el evaluado; antes de resolver, quien lo resuelve. */
function conCalificaciones(r: RecursoMock, f: FuncionRecurso | null) {
  if (f === "EVALUADO") return true
  if (r.estado === "RESUELTO") return r.resolucion?.por.nombre === persona()
  return puedeResolver(r, f)
}

const vencido = (r: RecursoMock, f: FuncionRecurso | null) =>
  f !== "EVALUADO" && plazoVencido({ estado: r.estado, resolverHasta: r.resolverHasta, hoy: HOY_DESEMPENO })

function filaRecurso(e: EvaluacionMock, r: RecursoMock, f: FuncionRecurso): RecursoRow {
  return {
    id: r.id,
    fk_evaluacion: e.id,
    evaluado: e.funcionario.nombre,
    tipo: r.tipo,
    presentado: r.presentado,
    resuelve: r.resuelve,
    estado: r.estado,
    plazo_vencido: SN(vencido(r, f)),
    funcion: f,
    puede_resolver: SN(puedeResolver(r, f)),
    motivo_no_resuelve: motivoNoResuelve(r, f),
  }
}

/** Las valoraciones registradas con lo que hace falta para ajustarlas y recalcular (D.3.REC.4). */
function valoracionesAjuste(e: EvaluacionMock): (ValoracionAjuste & { mock: ValoracionMock })[] {
  const protocolo = competenciasDe(e)
  return valoracionesDe(e)
    .filter((v) => v.estado === "REGISTRADA")
    .map((v) => ({
      mock: v,
      id: v.id,
      nombre: v.nombre,
      peso: v.peso,
      competencias: v.competencias.map((c) => {
        const comp = protocolo.find((x) => x.id === c.competenciaId)
        return { id: c.competenciaId, nombre: comp?.nombre ?? "", tipo: comp?.tipo ?? "FUNCIONAL", peso: comp?.peso ?? 1, puntaje: c.puntaje }
      }),
    }))
}

function filaValoracion(e: EvaluacionMock, v: ValoracionAjuste & { mock: ValoracionMock }): ValoracionRecursoRow {
  const protocolo = competenciasDe(e)
  return {
    id: v.id,
    nombre: v.nombre,
    peso: v.peso,
    calificacion: calculoDe(e, v.mock).calificacion,
    competencias: v.competencias.map((c) => ({ ...c, area_gestion: protocolo.find((x) => x.id === c.id)?.area_gestion ?? null })),
  }
}

function filaVersiones(e: EvaluacionMock): VersionValoracionRow[] {
  const versiones = versionesDe(e)
  return versiones
    .map((x, i) => {
      const valoraciones = x.valoraciones.map((v) => ({ nombre: v.nombre, peso: v.peso, calificacion: calculoDe(e, v).calificacion }))
      const final = calificacionFinal(valoraciones)
      return {
        version: x.version,
        origen: x.origen,
        fecha: x.fecha,
        valoraciones,
        calificacion_final: final,
        nivel: nivelDe(final),
        vigente: SN(i === versiones.length - 1),
      }
    })
    .reverse()
}

function detalleRecurso(e: EvaluacionMock, r: RecursoMock, f: FuncionRecurso): RecursoDetalleRow {
  const calificaciones = conCalificaciones(r, f)
  const quien = r.resolucion
    ? `${r.resolucion.por.nombre} (${ETIQUETA_FUNCION[r.resolucion.por.funcion === "SUPERIOR" ? "SUPERIOR" : "EVALUADOR"]})`
    : r.resuelve === "EVALUADOR"
      ? e.evaluador
        ? `${e.evaluador.nombre} (evaluador)`
        : null
      : superiorDe(e)
        ? `${superiorDe(e)} (superior jerárquico)`
        : null
  return {
    id: r.id,
    fk_evaluacion: e.id,
    evaluado: e.funcionario.nombre,
    tipo_evaluado: e.tipoEvaluado,
    ciclo: cicloDe(e).anio,
    tipo: r.tipo,
    presentado: r.presentado,
    motivos: r.motivos,
    soportes: r.soportes.map((nombre) => ({ id: null, nombre })),
    resuelve: r.resuelve,
    resuelve_por: quien,
    resolver_hasta: r.resolverHasta,
    estado: r.estado,
    plazo_vencido: SN(vencido(r, f)),
    decision: r.resolucion?.decision ?? null,
    motivacion: r.resolucion?.motivacion ?? null,
    resuelto: r.resolucion?.resueltoEl ?? null,
    con_calificaciones: SN(calificaciones),
    versiones: calificaciones && r.estado === "RESUELTO" ? filaVersiones(e) : null,
    valoraciones: puedeResolver(r, f) ? valoracionesAjuste(e).map((v) => filaValoracion(e, v)) : null,
    puede_resolver: SN(puedeResolver(r, f)),
    funcion: f,
  }
}

function recursoPorId(id: number) {
  for (const e of evaluacionesDb) {
    const r = e.recursos?.find((x) => x.id === id)
    if (r) return { e, r }
  }
  return null
}

// --- Solicitudes ----------------------------------------------------------------------------------------------

function funcionEnSolicitud(e: EvaluacionMock, s: SolicitudMock): FuncionRecurso | null {
  const yo = persona()
  if (esAdmTerritorial()) return "TERRITORIAL"
  if (superiorDe(e) === yo) return "SUPERIOR"
  if (s.evaluador === yo || s.presentadaPor.nombre === yo || e.evaluador?.nombre === yo) return "EVALUADOR"
  if (e.funcionario.nombre === yo) return "EVALUADO"
  return null
}

const puedeDecidir = (s: SolicitudMock, f: FuncionRecurso | null) => s.estado === "PRESENTADA" && f === "SUPERIOR"

function motivoNoDecide(s: SolicitudMock, f: FuncionRecurso | null): string | null {
  if (puedeDecidir(s, f)) return null
  if (s.estado === "DECIDIDA") return "La solicitud ya está decidida: contra la decisión no hay recurso."
  return "Las solicitudes sobre el evaluador las decide el superior jerárquico."
}

function filaSolicitud(e: EvaluacionMock, s: SolicitudMock, f: FuncionRecurso): SolicitudRow {
  return {
    id: s.id,
    fk_evaluacion: e.id,
    evaluado: e.funcionario.nombre,
    // No se muestra a quien es el evaluador (D.3.SOL.3).
    evaluador: f === "EVALUADOR" ? null : s.evaluador,
    tipo: s.tipo,
    presentada: s.presentada,
    estado: s.estado,
    funcion: f,
    puede_decidir: SN(puedeDecidir(s, f)),
    motivo_no_decide: motivoNoDecide(s, f),
  }
}

function solicitudPorId(id: number) {
  for (const e of evaluacionesDb) {
    const s = e.solicitudes?.find((x) => x.id === id)
    if (s) return { e, s }
  }
  return null
}

/** Las evaluaciones a cargo de quien consulta en las que puede presentar un impedimento (D.3.SOL.3). */
const evaluacionesImpedimento = () =>
  evaluacionesDb
    .filter(
      (e) =>
        e.evaluador?.nombre === persona() &&
        CON_EVALUADOR_ACTIVO.includes(e.estado) &&
        !solicitudesDe(e).some((s) => s.tipo === "IMPEDIMENTO" && s.estado === "PRESENTADA"),
    )
    .sort((a, b) => cicloDe(b).anio - cicloDe(a).anio || a.funcionario.nombre.localeCompare(b.funcionario.nombre))

/** Candidatos a evaluador sustituto: nunca el evaluador anterior (contra quien va la solicitud) ni el evaluado. */
const sustitutos = (e: EvaluacionMock, s: SolicitudMock): SustitutoRow[] =>
  candidatosEvaluador(e).filter((c) => c.nombre !== s.evaluador && c.nombre !== e.funcionario.nombre)

/** Contrato: docs/evaluacion-desempeno/contrato-back.md, §5. */
export const evaluacionDesempenoRecursosHandlers = [
  // --- Recursos (D.3.REC) -----------------------------------------------------------------------------------
  http.post(`${BASE}/recursos/query`, async ({ request }) => {
    await delay(200)
    const b = (await request.json()) as { BUSCAR?: string; ESTADO?: string[]; PAGE_INDEX?: number; PAGE_SIZE?: number }
    const t = sinTildes((b.BUSCAR ?? "").trim())
    const lista: RecursoRow[] = []
    for (const e of evaluacionesDb) {
      for (const r of e.recursos ?? []) {
        const f = funcionEnRecurso(e, r)
        if (!f) continue
        if (b.ESTADO?.length && !b.ESTADO.includes(r.estado)) continue
        if (t && !sinTildes(e.funcionario.nombre).includes(t)) continue
        lista.push(filaRecurso(e, r, f))
      }
    }
    // Primero los que están por resolver; dentro de cada estado, los más recientes.
    lista.sort((x, y) => (x.estado === y.estado ? y.presentado.localeCompare(x.presentado) : x.estado === "PRESENTADO" ? -1 : 1))
    return rows(paginar(lista, b))
  }),

  http.get(`${BASE}/recursos/:id`, async ({ params }) => {
    await delay(150)
    const hallado = recursoPorId(Number(params.id))
    const f = hallado ? funcionEnRecurso(hallado.e, hallado.r) : null
    if (!hallado || !f) return error("Recurso no encontrado.", 404)
    return rows([detalleRecurso(hallado.e, hallado.r, f)])
  }),

  http.put(`${BASE}/recursos/:id/resolver`, async ({ params, request }) => {
    await delay(300)
    const hallado = recursoPorId(Number(params.id))
    const f = hallado ? funcionEnRecurso(hallado.e, hallado.r) : null
    if (!hallado || !f) return error("Recurso no encontrado.", 404)
    const { e, r } = hallado
    if (r.estado === "RESUELTO") return error("El recurso ya está resuelto.", 409)
    if (!puedeResolver(r, f)) return error(motivoNoResuelve(r, f)!, 403)
    const b = (await request.json()) as {
      DECISION?: string
      MOTIVACION?: string
      AJUSTES?: { FK_VALORACION?: number; COMPETENCIAS?: { FK_COMPETENCIA?: number; PUNTAJE?: number | null; SUSTENTO?: string }[] }[]
    }
    if (b.DECISION !== "CONFIRMA" && b.DECISION !== "MODIFICA") return error("Elija la decisión del recurso.")
    const malo = largo(b.MOTIVACION, "La motivación de la decisión", 1, MOTIVACION_RECURSO_MAX)
    if (malo) return error(malo)
    let ajustes: AjusteMock[] = []
    if (b.DECISION === "MODIFICA") {
      const registradas = valoracionesAjuste(e)
      const pedidos = b.AJUSTES ?? []
      const ids = pedidos.map((a) => Number(a.FK_VALORACION))
      if (!pedidos.length || pedidos.length > MAX_VALORACIONES_AJUSTE || new Set(ids).size !== ids.length) {
        return error(`Elija de una a ${MAX_VALORACIONES_AJUSTE} valoraciones para ajustar.`)
      }
      if (ids.some((id) => !registradas.some((v) => v.id === id))) return error("Elija valoraciones registradas del ciclo.")
      const escritos = pedidos.map((a) => ({
        valoracionId: Number(a.FK_VALORACION),
        competencias: (a.COMPETENCIAS ?? []).map((c) => ({ id: Number(c.FK_COMPETENCIA), puntaje: c.PUNTAJE ?? null, sustento: String(c.SUSTENTO ?? "") })),
      }))
      const competenciaAjena = escritos.some((a) => {
        const v = registradas.find((x) => x.id === a.valoracionId)!
        return a.competencias.some((c) => !v.competencias.some((x) => x.id === c.id))
      })
      if (competenciaAjena) return error("Ajuste solo competencias de la valoración.")
      const problemas = problemasAjuste(registradas, escritos)
      if (problemas.length) return error(problemas[0].mensaje)
      ajustes = escritos.map((a) => ({
        valoracionId: a.valoracionId,
        competencias: a.competencias.map((c) => ({ competenciaId: c.id, puntaje: c.puntaje as number, sustento: c.sustento.trim() })),
      }))
    }
    resolverRecurso(e, r, {
      decision: b.DECISION,
      motivacion: b.MOTIVACION!.trim(),
      ajustes,
      el: ahora(),
      por: { nombre: persona(), funcion: f === "SUPERIOR" ? "SUPERIOR" : "EVALUADOR" },
    })
    // El aviso al evaluado no lleva calificaciones (Regla 3).
    return rows<ResultadoResolucionRow>([{ id: r.id, estado_evaluacion: e.estado, aviso: `Se avisó a ${e.funcionario.nombre}, sin calificaciones.` }])
  }),

  // --- Solicitudes sobre el evaluador (D.3.SOL) -------------------------------------------------------------
  http.post(`${BASE}/solicitudes/query`, async ({ request }) => {
    await delay(200)
    const b = (await request.json()) as { BUSCAR?: string; TIPO?: string[]; ESTADO?: string[]; PAGE_INDEX?: number; PAGE_SIZE?: number }
    const t = sinTildes((b.BUSCAR ?? "").trim())
    const lista: SolicitudRow[] = []
    for (const e of evaluacionesDb) {
      for (const s of e.solicitudes ?? []) {
        const f = funcionEnSolicitud(e, s)
        if (!f) continue
        if (b.TIPO?.length && !b.TIPO.includes(s.tipo)) continue
        if (b.ESTADO?.length && !b.ESTADO.includes(s.estado)) continue
        if (t && !sinTildes(e.funcionario.nombre).includes(t) && !sinTildes(s.evaluador).includes(t)) continue
        lista.push(filaSolicitud(e, s, f))
      }
    }
    lista.sort((x, y) => (x.estado === y.estado ? y.presentada.localeCompare(x.presentada) : x.estado === "PRESENTADA" ? -1 : 1))
    return rows(paginar(lista, b))
  }),

  http.get(`${BASE}/solicitudes/evaluaciones-impedimento`, async () => {
    await delay(150)
    return rows<EvaluacionImpedimentoRow>(
      evaluacionesImpedimento().map((e) => ({ id: e.id, evaluado: e.funcionario.nombre, tipo_evaluado: e.tipoEvaluado, ciclo: cicloDe(e).anio })),
    )
  }),

  http.get(`${BASE}/solicitudes/:id`, async ({ params }) => {
    await delay(150)
    const hallado = solicitudPorId(Number(params.id))
    const f = hallado ? funcionEnSolicitud(hallado.e, hallado.s) : null
    if (!hallado || !f) return error("Solicitud no encontrada.", 404)
    const { e, s } = hallado
    return rows<SolicitudDetalleRow>([
      {
        ...filaSolicitud(e, s, f),
        causal: s.causal,
        soportes: s.soportes.map((nombre) => ({ id: null, nombre })),
        presentada_por: s.presentadaPor,
        decision: s.decision
          ? { decision: s.decision.decision, sustituto: s.decision.sustituto, motivacion: s.decision.motivacion, decidida_el: s.decision.decididaEl, por: s.decision.por }
          : null,
      },
    ])
  }),

  http.get(`${BASE}/solicitudes/:id/sustitutos`, async ({ params }) => {
    await delay(100)
    const hallado = solicitudPorId(Number(params.id))
    if (!hallado || !funcionEnSolicitud(hallado.e, hallado.s)) return error("Solicitud no encontrada.", 404)
    if (funcionEnSolicitud(hallado.e, hallado.s) !== "SUPERIOR") return error("El evaluador sustituto lo nombra el superior jerárquico.", 403)
    return rows(sustitutos(hallado.e, hallado.s))
  }),

  // JSON: FK_EVALUACION, CAUSAL y SOPORTES (ids subidos antes con POST /soporte; impedimento, D.3.SOL.3).
  http.post(`${BASE}/solicitudes`, async ({ request }) => {
    await delay(350)
    const b = (await request.json()) as { FK_EVALUACION?: number; CAUSAL?: string; SOPORTES?: unknown }
    const e = evaluacionesImpedimento().find((x) => x.id === Number(b.FK_EVALUACION))
    if (!e) return error("Elija una evaluación a su cargo, en curso y sin otro impedimento por decidir.")
    const malo = largo(b.CAUSAL, "La causal y los hechos", 1, CAUSAL_SOLICITUD_MAX)
    if (malo) return error(malo)
    const subidos = soportesDe(b.SOPORTES ?? [], 0, MAX_SOPORTES_SOLICITUD)
    if ("error" in subidos) return error(subidos.error)
    const soportes = subidos.archivos.map((a) => ({ name: a.nombre, size: 0 }))
    for (const archivo of soportes) {
      const p = problemaSoporte(archivo, EXTENSIONES_SOPORTE_SOLICITUD)
      if (p) return error(p)
    }
    const s = presentarSolicitud(e, {
      tipo: "IMPEDIMENTO",
      causal: String(b.CAUSAL).trim(),
      soportes: soportes.map((x) => x.name),
      presentada: ahora(),
      presentadaPor: { nombre: persona(), funcion: "EVALUADOR" },
    })
    return rows([{ id: s.id }], { status: 201 })
  }),

  http.put(`${BASE}/solicitudes/:id/decidir`, async ({ params, request }) => {
    await delay(300)
    const hallado = solicitudPorId(Number(params.id))
    const f = hallado ? funcionEnSolicitud(hallado.e, hallado.s) : null
    if (!hallado || !f) return error("Solicitud no encontrada.", 404)
    const { e, s } = hallado
    if (s.estado === "DECIDIDA") return error("La solicitud ya está decidida: contra la decisión no hay recurso.", 409)
    if (!puedeDecidir(s, f)) return error(motivoNoDecide(s, f)!, 403)
    const b = (await request.json()) as { DECISION?: string; FK_SUSTITUTO?: number | null; MOTIVACION?: string }
    const decision = b.DECISION === "ACEPTADA" || b.DECISION === "RECHAZADA" ? b.DECISION : ""
    const sustituto = decision === "ACEPTADA" ? (sustitutos(e, s).find((c) => c.id === b.FK_SUSTITUTO) ?? null) : null
    const problema = problemaDecisionSolicitud({
      decision,
      sustitutoId: decision === "ACEPTADA" ? (sustituto?.id ?? (b.FK_SUSTITUTO || null)) : null,
      evaluadorAnteriorId: e.evaluador?.id ?? null,
      evaluadoId: e.funcionario.id,
    })
    if (problema) return error(problema)
    if (decision === "ACEPTADA" && !sustituto) return error("El evaluador sustituto no puede ser el evaluador anterior ni el evaluado.")
    const malo = largo(b.MOTIVACION, "La motivación", 1, MOTIVACION_SOLICITUD_MAX)
    if (malo) return error(malo)
    decidirSolicitud(e, s, {
      decision: decision as "ACEPTADA" | "RECHAZADA",
      sustituto: sustituto ? { id: sustituto.id, nombre: sustituto.nombre, cargo: sustituto.cargo.toLowerCase() } : null,
      motivacion: b.MOTIVACION!.trim(),
      el: ahora(),
      por: persona(),
    })
    return rows([{ id: s.id, evaluador: e.evaluador?.nombre ?? null }])
  }),
]
