/**
 * Recursos y solicitudes sobre el evaluador en memoria (fase 4: el evaluado los presenta en Mi evaluación, D.6.MIE.3
 * a 5; fase 5: se listan, se resuelven y se deciden en Recursos y solicitudes, D.3). Como `ficha.ts` y
 * `valoracion.ts`, completa las evaluaciones de `evaluaciones.ts` (la entidad central) con `completarEvaluaciones`,
 * así `reiniciarEvaluaciones()` los restaura.
 *
 * ## Forma (campos opcionales de `EvaluacionMock`)
 *
 * - `recursos?: RecursoMock[]`: todos los recursos de la evaluación en orden de presentación, también los resueltos
 *   (nada se elimina). Cada tipo se presenta una vez. `resuelve` dice quién lo resuelve: la reposición el evaluador y
 *   la apelación el superior jerárquico (se remite sola). `resolverHasta` = presentación + 15 días hábiles (Regla 9,
 *   `sumarDiasHabiles` de `valoracion.ts`); la marca «Plazo vencido» de D.3.REC.1 sale de comparar con hoy
 *   (`plazoVencido` de `lib/recursos.ts`). Resuelto, `resolucion` guarda la decisión, la motivación, la fecha y hora
 *   y quién lo resolvió con su función.
 * - `solicitudes?: SolicitudMock[]`: impedimentos (los presenta el evaluador, D.3.SOL.3) y recusaciones (el evaluado,
 *   D.6.MIE.4), contra `evaluador` (el nombre de quien evaluaba al presentarla). Decidida, `decision` guarda la
 *   decisión, el sustituto, la motivación, la fecha y quién decidió.
 * - `versionesValoracion?: VersionValoracionMock[]`: las versiones de la valoración (D.3.REC.5; Regla 19). La versión 1
 *   («Valoración registrada») se toma al primer uso con las valoraciones registradas; cada recurso resuelto con
 *   «Modifica la evaluación» agrega una («Ajustada por el recurso») con la copia completa de las valoraciones. La
 *   última es la Vigente y es la que queda en `valoraciones` (la que leen la ficha, Mi evaluación y el consolidado);
 *   las anteriores no se eliminan.
 * - `solicitudEvaluacion?: SolicitudEvaluacionMock | null`: el evaluado pidió la evaluación tras vencer la etapa de
 *   valoración sin hacerse (D.6.MIE.5; a quiénes se avisó).
 *
 * ## Reglas de estado
 *
 * - Presentar un recurso pasa la evaluación de Notificada a **En recurso** y guarda `estadoAnterior` (Notificada). Al
 *   resolverlo (`resolverRecurso`), la evaluación vuelve a ese estado (Notificada, contrato §5) si no queda otro
 *   recurso por resolver; el paso a En firme sigue abierto (pregunta 1 del contrato).
 * - Presentar una solicitud (impedimento o recusación) pone `conSolicitud = true` (marca «Con solicitud sobre el
 *   evaluador»; bloquea registrar valoraciones y notificar). Al decidirla (`decidirSolicitud`), `conSolicitud` vuelve
 *   a false si no queda otra presentada y, si se acepta, `evaluador` pasa al sustituto (el anterior pierde el acceso).
 *
 * ## Datos de las pantallas
 *
 * | Evaluación | Qué | Pantalla |
 * |---|---|---|
 * | Luisa Duarte (503, IE Central 2026) | Reposición presentada el 03/12/2026 · 10:42, la resuelve el evaluador. Valoración I 78,0 y final 69,9 (registrada el 25/11/2026): final 73, Satisfactorio | D.3.REC.1, 2, 4 y 5 |
 * | Rosa Beltrán (IE Los Pinos 2026) | Apelación presentada el 20/11/2026 · 14:05, la resuelve el superior jerárquico (Raúl Méndez), con «Plazo vencido» | D.3.REC.1, 2a a 2c |
 * | 1.ª notificada generada de IE Central sin plan | Reposición resuelta por Martha López con «Confirma la evaluación» (un recurso Resuelto en el listado y su detalle con una sola versión) | D.3.REC.1 y 5 |
 * | Sandra Pineda (506, IE Central 2026) | Recusación contra Martha López del 05/11/2026, presentada | D.3.SOL.1 y 2 |
 * | Hugo Prieto (ciclo de rectores 2026) | Impedimento que presentó Jorge Salazar el 28/10/2026, aceptado: Pilar Quintero es la evaluadora sustituta | D.3.SOL.1 |
 *
 * Rosa Beltrán: con 15 días hábiles, la apelación del 20/11/2026 vence el 14/12/2026 y el 04/12 aún no tendría «Plazo
 * vencido» como dice D.3.REC.1 (pregunta 46): su `resolverHasta` se fija en el 03/12/2026 para que la marca salga como
 * en la pantalla. Su notificación generada (24/11) quedaba después del recurso, así que se mueve al 13/11/2026.
 * Luisa Duarte: las cifras de D.3.REC.4 y 5 (78,0 · 69,9 → 73) con las cinco competencias del protocolo de docentes;
 * el prototipo dibuja cuatro (sin Comunicación), así que «74,4 → 76» sale ajustando Trabajo en equipo (55 → 85) y
 * Comunicación (65 → 80): con solo Trabajo en equipo, la valoración final queda en 72,9 y la final en 75.
 * Hugo Prieto: el ciclo de rectores no tiene superior jerárquico designado en los datos (D.1.REC.7), así que su
 * impedimento solo lo ven el Administrador territorial y Jorge Salazar; y su exclusión del ciclo (02/03/2026) es
 * anterior al impedimento (la pantalla no lo explica).
 */
import type { EstadoEvaluacion, TipoRecurso } from "@/features/evaluacion-desempeno/api/types"
import { DIAS_RESOLVER_RECURSO } from "@/features/evaluacion-desempeno/lib/mi-evaluacion"
import { CICLO_IE_CENTRAL_2026, CICLO_RECTORES_2026 } from "@/mocks/db/evaluacion-desempeno/ciclos"
import { completarEvaluaciones, EVALUACION, type EvaluacionMock, type PersonaRef } from "@/mocks/db/evaluacion-desempeno/evaluaciones"
import { competenciasDe, type AutoriaMock } from "@/mocks/db/evaluacion-desempeno/ficha"
import { sumarDiasHabiles, valoracionesDe, type ValoracionMock } from "@/mocks/db/evaluacion-desempeno/valoracion"

export interface RecursoMock {
  id: number
  tipo: TipoRecurso
  /** Fecha y hora de presentación (`2026-12-03T10:42`); la lista muestra solo la fecha. */
  presentado: string
  motivos: string
  /** Nombres de los soportes (el back guarda ids del file-service). */
  soportes: string[]
  /** Quién lo resuelve: el evaluador (reposición) o el superior jerárquico (apelación). */
  resuelve: "EVALUADOR" | "SUPERIOR"
  /** Presentación + 15 días hábiles. */
  resolverHasta: string
  estado: "PRESENTADO" | "RESUELTO"
  /** Estado de la evaluación al presentarlo (para volver a él al resolver). */
  estadoAnterior: EstadoEvaluacion
  /** D.3.REC.2 a 5: quién lo resolvió, con su función («Martha López (evaluador)»). */
  resolucion: {
    decision: "CONFIRMA" | "MODIFICA"
    motivacion: string
    /** Fecha y hora (`2026-12-04T15:10`). */
    resueltoEl: string
    por: AutoriaMock
  } | null
}

export interface SolicitudMock {
  id: number
  tipo: "IMPEDIMENTO" | "RECUSACION"
  presentada: string
  /** Causal y hechos (hasta 1000). */
  causal: string
  soportes: string[]
  /** El evaluado (recusación) o el evaluador (impedimento). */
  presentadaPor: AutoriaMock
  /** Contra quién: el evaluador al presentarla. */
  evaluador: string
  estado: "PRESENTADA" | "DECIDIDA"
  /** D.3.SOL.2. */
  decision: {
    decision: "ACEPTADA" | "RECHAZADA"
    sustituto: string | null
    motivacion: string
    /** Fecha y hora. */
    decididaEl: string
    /** Quien decidió (el superior jerárquico). */
    por: string
  } | null
}

export interface SolicitudEvaluacionMock {
  fecha: string
  /** «Martha López (evaluador)», «Raúl Méndez (superior jerárquico)». */
  avisados: string[]
}

/** Una versión de la valoración (D.3.REC.5): copia completa de las valoraciones de la evaluación en ese momento. */
export interface VersionValoracionMock {
  version: number
  origen: "REGISTRADA" | "AJUSTADA"
  fecha: string
  valoraciones: ValoracionMock[]
  /** El recurso que la originó (las ajustadas). */
  recursoId: number | null
}

// --- Ids ------------------------------------------------------------------------------------------------------

let siguienteRecurso = 9800
let siguienteSolicitud = 9900
export const nuevoIdRecurso = () => siguienteRecurso++
export const nuevoIdSolicitud = () => siguienteSolicitud++

export const recursosDe = (e: EvaluacionMock) => (e.recursos ??= [])
export const solicitudesDe = (e: EvaluacionMock) => (e.solicitudes ??= [])

/** El recurso por resolver de la evaluación, si lo hay. */
export const recursoPresentado = (e: EvaluacionMock) => recursosDe(e).find((r) => r.estado === "PRESENTADO") ?? null
/** El último recurso resuelto, si lo hay. */
export const recursoResuelto = (e: EvaluacionMock) =>
  [...recursosDe(e)].reverse().find((r) => r.estado === "RESUELTO") ?? null
/** La solicitud sobre el evaluador sin decidir, si la hay. */
export const solicitudPresentada = (e: EvaluacionMock) => solicitudesDe(e).find((s) => s.estado === "PRESENTADA") ?? null

/**
 * Las versiones de la valoración; la primera («Valoración registrada») se toma al primer uso con lo registrado, con
 * la fecha de registro de la valoración final.
 */
export function versionesDe(e: EvaluacionMock): VersionValoracionMock[] {
  if (!e.versionesValoracion?.length) {
    const valoraciones = valoracionesDe(e)
    const final = valoraciones.find((v) => v.tipo === "VALORACION_FINAL")
    e.versionesValoracion = [
      {
        version: 1,
        origen: "REGISTRADA",
        fecha: final?.registradaEl ?? e.fechas.valorada ?? "",
        valoraciones: structuredClone(valoraciones),
        recursoId: null,
      },
    ]
  }
  return e.versionesValoracion
}

// --- Escrituras -----------------------------------------------------------------------------------------------

/** Presenta un recurso: la evaluación pasa a En recurso. */
export function presentarRecurso(e: EvaluacionMock, v: { tipo: TipoRecurso; motivos: string; soportes: string[]; presentado: string }): RecursoMock {
  const r: RecursoMock = {
    id: nuevoIdRecurso(),
    tipo: v.tipo,
    presentado: v.presentado,
    motivos: v.motivos,
    soportes: v.soportes,
    resuelve: v.tipo === "REPOSICION" ? "EVALUADOR" : "SUPERIOR",
    resolverHasta: sumarDiasHabiles(v.presentado, DIAS_RESOLVER_RECURSO),
    estado: "PRESENTADO",
    estadoAnterior: e.estado,
    resolucion: null,
  }
  recursosDe(e).push(r)
  e.estado = "EN_RECURSO"
  return r
}

/** Presenta una solicitud sobre el evaluador: marca la evaluación «Con solicitud sobre el evaluador». */
export function presentarSolicitud(
  e: EvaluacionMock,
  v: { tipo: SolicitudMock["tipo"]; causal: string; soportes: string[]; presentada: string; presentadaPor: AutoriaMock },
): SolicitudMock {
  const s: SolicitudMock = {
    id: nuevoIdSolicitud(),
    tipo: v.tipo,
    presentada: v.presentada,
    causal: v.causal,
    soportes: v.soportes,
    presentadaPor: v.presentadaPor,
    evaluador: e.evaluador?.nombre ?? "",
    estado: "PRESENTADA",
    decision: null,
  }
  solicitudesDe(e).push(s)
  e.conSolicitud = true
  return s
}

export interface AjusteMock {
  valoracionId: number
  competencias: { competenciaId: number; puntaje: number; sustento: string }[]
}

/**
 * Resuelve un recurso (D.3.REC.2 a 4). Con «Modifica la evaluación», aplica los ajustes a las valoraciones (puntaje y
 * sustento del ajuste), conserva la versión anterior y agrega la ajustada como Vigente (Regla 19). La evaluación
 * vuelve a su estado anterior (Notificada) si no queda otro recurso por resolver. Las validaciones las hace el handler.
 */
export function resolverRecurso(
  e: EvaluacionMock,
  r: RecursoMock,
  v: { decision: "CONFIRMA" | "MODIFICA"; motivacion: string; ajustes: AjusteMock[]; el: string; por: AutoriaMock },
) {
  if (v.decision === "MODIFICA") {
    const versiones = versionesDe(e)
    const valoraciones = valoracionesDe(e)
    for (const a of v.ajustes) {
      const val = valoraciones.find((x) => x.id === a.valoracionId)
      for (const c of a.competencias) {
        const comp = val?.competencias.find((x) => x.competenciaId === c.competenciaId)
        if (!comp || comp.puntaje === c.puntaje) continue
        comp.puntaje = c.puntaje
        comp.sustento = c.sustento
      }
    }
    versiones.push({ version: versiones.length + 1, origen: "AJUSTADA", fecha: v.el.slice(0, 10), valoraciones: structuredClone(valoraciones), recursoId: r.id })
  }
  r.estado = "RESUELTO"
  r.resolucion = { decision: v.decision, motivacion: v.motivacion, resueltoEl: v.el, por: v.por }
  if (!recursoPresentado(e)) e.estado = r.estadoAnterior
}

/**
 * Decide una solicitud sobre el evaluador (D.3.SOL.2). Aceptada: el sustituto pasa a ser el evaluador (el anterior
 * pierde el acceso; si era apoyo de esta evaluación, deja de serlo). La marca se quita si no queda otra presentada.
 */
export function decidirSolicitud(
  e: EvaluacionMock,
  s: SolicitudMock,
  v: { decision: "ACEPTADA" | "RECHAZADA"; sustituto: PersonaRef | null; motivacion: string; el: string; por: string },
) {
  s.estado = "DECIDIDA"
  s.decision = { decision: v.decision, sustituto: v.decision === "ACEPTADA" ? (v.sustituto?.nombre ?? null) : null, motivacion: v.motivacion, decididaEl: v.el, por: v.por }
  if (v.decision === "ACEPTADA" && v.sustituto) {
    e.evaluador = v.sustituto
    e.apoyos = e.apoyos.filter((a) => a.nombre !== v.sustituto!.nombre)
  }
  e.conSolicitud = solicitudesDe(e).some((x) => x.estado === "PRESENTADA")
}

// --- Datos ----------------------------------------------------------------------------------------------------

/** Escribe puntajes registrados por nombre de competencia (para que las cifras sean las de las pantallas). */
function puntajes(e: EvaluacionMock, v: ValoracionMock, datos: Record<string, number>, sustento: string) {
  const protocolo = competenciasDe(e)
  for (const c of v.competencias) {
    const nombre = protocolo.find((x) => x.id === c.competenciaId)?.nombre ?? ""
    if (nombre in datos) {
      c.puntaje = datos[nombre]
      c.sustento = sustento
    }
  }
}

/** D.3.REC.4 y 5: Valoración I 78,0 y final 69,9 → calificación final 73 (Satisfactorio). */
function valoracionLuisa(e: EvaluacionMock) {
  const [v1, final] = valoracionesDe(e)
  puntajes(e, v1, { "Gestión académica": 80, "Gestión administrativa": 80, Liderazgo: 72, "Trabajo en equipo": 74, Comunicación: 74 }, "Cumple con lo esperado en la competencia según las evidencias de la carpeta y los seguimientos.")
  puntajes(e, final, { "Gestión académica": 74, "Gestión administrativa": 68, "Trabajo en equipo": 55, Liderazgo: 75, Comunicación: 65 }, "Valoración con las evidencias de la carpeta y los seguimientos del año.")
  final.registradaEl = "2026-11-25"
  e.fechas.valorada = "2026-11-25"
  for (const n of e.notificaciones ?? []) n.registradaEl = "2026-11-25"
}

let resueltoDeEjemplo = false

completarEvaluaciones((e) => {
  e.recursos ??= []
  e.solicitudes ??= []
  e.solicitudEvaluacion ??= null
  if (e.id === EVALUACION.LUISA_DUARTE) {
    valoracionLuisa(e)
    e.recursos = [
      {
        id: nuevoIdRecurso(),
        tipo: "REPOSICION",
        presentado: "2026-12-03T10:42",
        motivos: "Solicito revisar la competencia Trabajo en equipo; adjunto el acta de las jornadas de planeación.",
        soportes: ["acta-jornadas-planeacion.pdf"],
        resuelve: "EVALUADOR",
        resolverHasta: sumarDiasHabiles("2026-12-03", DIAS_RESOLVER_RECURSO),
        estado: "PRESENTADO",
        estadoAnterior: "NOTIFICADA",
        resolucion: null,
      },
    ]
  }
  if (e.funcionario.nombre === "Rosa Beltrán" && e.estado === "EN_RECURSO") {
    // La notificación va antes de la apelación (la generada caía el 24/11).
    e.fechas.valorada = "2026-11-10"
    e.fechas.notificada = "2026-11-13"
    for (const n of e.notificaciones ?? []) {
      n.registradaEl = "2026-11-10"
      if (n.fechaHora) n.fechaHora = "2026-11-13T09:00"
    }
    for (const v of e.valoraciones ?? []) if (v.tipo === "VALORACION_FINAL") v.registradaEl = "2026-11-10"
    e.recursos = [
      {
        id: nuevoIdRecurso(),
        tipo: "APELACION",
        presentado: "2026-11-20T14:05",
        motivos: "Solicito que el superior revise la valoración de Liderazgo; adjunto el informe de los proyectos de aula.",
        soportes: ["informe-proyectos-de-aula.pdf"],
        resuelve: "SUPERIOR",
        // D.3.REC.1 la muestra con «Plazo vencido» (pregunta 46): ver el comentario de arriba.
        resolverHasta: "2026-12-03",
        estado: "PRESENTADO",
        estadoAnterior: "NOTIFICADA",
        resolucion: null,
      },
    ]
  }
  if (e.id === EVALUACION.SANDRA_PINEDA) {
    e.solicitudes = [
      {
        id: nuevoIdSolicitud(),
        tipo: "RECUSACION",
        presentada: "2026-11-05T08:30",
        causal: "Conflicto de intereses con la evaluada por un proceso disciplinario previo.",
        soportes: [],
        presentadaPor: { nombre: "Sandra Pineda", funcion: "EVALUADO" },
        evaluador: "Martha López",
        estado: "PRESENTADA",
        decision: null,
      },
    ]
  }
  if (e.cicloId === CICLO_RECTORES_2026 && e.funcionario.nombre === "Hugo Prieto") {
    e.solicitudes = [
      {
        id: nuevoIdSolicitud(),
        tipo: "IMPEDIMENTO",
        presentada: "2026-10-28T09:20",
        causal: "Soy pariente del rector evaluado dentro del segundo grado de afinidad.",
        soportes: ["registro-civil-matrimonio.pdf"],
        presentadaPor: { nombre: "Jorge Salazar", funcion: "EVALUADOR" },
        evaluador: "Jorge Salazar",
        estado: "DECIDIDA",
        decision: {
          decision: "ACEPTADA",
          sustituto: "Pilar Quintero",
          motivacion: "Se acredita el parentesco con el registro civil; se designa a Pilar Quintero como evaluadora.",
          decididaEl: "2026-10-30T11:00",
          por: "Raúl Méndez",
        },
      },
    ]
  }
  // Un recurso ya resuelto con «Confirma la evaluación» (la evaluación sigue Notificada, con una sola versión).
  if (
    !resueltoDeEjemplo &&
    e.cicloId === CICLO_IE_CENTRAL_2026 &&
    e.estado === "NOTIFICADA" &&
    e.id > EVALUACION.LUIS_HERRERA &&
    !e.plan?.acciones.length &&
    e.fechas.notificada
  ) {
    resueltoDeEjemplo = true
    const presentado = sumarDiasHabiles(e.fechas.notificada, 2)
    e.recursos = [
      {
        id: nuevoIdRecurso(),
        tipo: "REPOSICION",
        presentado: `${presentado}T08:45`,
        motivos: "Solicito revisar el puntaje de Gestión administrativa: los registros de notas se entregaron dentro de los plazos.",
        soportes: ["reporte-plataforma-notas.pdf"],
        resuelve: "EVALUADOR",
        resolverHasta: sumarDiasHabiles(presentado, DIAS_RESOLVER_RECURSO),
        estado: "RESUELTO",
        estadoAnterior: "NOTIFICADA",
        resolucion: {
          decision: "CONFIRMA",
          motivacion: "Los registros de la plataforma muestran entregas fuera de plazo en el segundo período; se confirma la evaluación.",
          resueltoEl: `${sumarDiasHabiles(presentado, 1)}T15:30`,
          por: { nombre: "Martha López", funcion: "EVALUADOR" },
        },
      },
    ]
  }
})
