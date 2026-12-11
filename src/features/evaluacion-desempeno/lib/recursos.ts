import type { NivelDesempeno, TipoCompetencia } from "@/features/evaluacion-desempeno/api/types"
import {
  calcularValoracion,
  calificacionFinal,
  nivelDe,
  puntajeValido,
  SUSTENTO_MAX,
  SUSTENTO_MIN,
} from "@/features/evaluacion-desempeno/lib/valoracion"

/**
 * Reglas puras de Recursos y solicitudes sobre el evaluador (D.3; informe, Reglas 19 y 20; contrato §5), compartidas
 * con el mock. El back decide y recalcula; el front valida con los mismos límites mientras se escribe y arma la vista
 * previa de la valoración ajustada con las reglas de `lib/valoracion.ts` (las mismas de la ficha).
 *
 * - Recurso: Presentado → Resuelto. La reposición la resuelve el evaluador; la apelación, el superior jerárquico.
 *   «Confirma la evaluación» la deja como estaba (vuelve a Notificada); «Modifica la evaluación» abre la valoración
 *   ajustada: de una a tres valoraciones del ciclo con los puntajes nuevos y el sustento de cada cambio. La versión
 *   anterior de la valoración se conserva (Regla 19) y la ajustada queda Vigente.
 * - Solicitud sobre el evaluador (impedimento o recusación): Presentada → Decidida por el superior jerárquico.
 *   Aceptada nombra un evaluador sustituto, que nunca es el evaluador anterior ni el evaluado. Contra la decisión no
 *   hay recurso.
 */

// --- Límites de los formularios (D.3.REC.2 y 4, D.3.SOL.2 y 3) -------------------------------------------------

export const MOTIVACION_RECURSO_MAX = 3000
export const MOTIVACION_SOLICITUD_MAX = 1000
/** «Valoraciones que se ajustan»: de una a tres, según las del ciclo (D.3.REC.4). */
export const MAX_VALORACIONES_AJUSTE = 3
/** El sustento del ajuste usa los límites del sustento de la valoración (la pantalla no los dice: pregunta 48). */
export const SUSTENTO_AJUSTE_MIN = SUSTENTO_MIN
export const SUSTENTO_AJUSTE_MAX = SUSTENTO_MAX

// --- Textos de las pantallas -----------------------------------------------------------------------------------

/** «Resolver recurso» o «Resolver apelación» (D.3.REC.3 y 3a): la acción lleva el nombre del recurso. */
export const accionResolver = (tipo: string) => (tipo === "APELACION" ? "Resolver apelación" : "Resolver recurso")

/** D.3.REC.2b: aviso del modal con «Modifica la evaluación». */
export const TEXTO_MODIFICA =
  "Al resolver se abre la valoración ajustada: la versión anterior se conserva y se avisa al evaluado, sin calificaciones."
/** D.3.SOL.2 (informe, Regla 20). */
export const TEXTO_SIN_RECURSO = "Contra la decisión no hay recurso."
/** Regla 3 en el detalle del recurso (D.3.REC.5). */
export const TEXTO_RESERVA_RECURSO = "Las calificaciones y las versiones de la valoración solo las ven quien resolvió el recurso y el evaluado."

// --- Plazos ----------------------------------------------------------------------------------------------------

/**
 * Marca «Plazo vencido» (D.3.REC.1): el recurso sigue Presentado después del día en que vencía (los plazos vencen a
 * las 11:59 p. m. de ese día; Regla 9). Fechas `yyyy-MM-dd` (la de presentación puede traer la hora).
 */
export const plazoVencido = (p: { estado: "PRESENTADO" | "RESUELTO"; resolverHasta: string | null; hoy: string }) =>
  p.estado === "PRESENTADO" && Boolean(p.resolverHasta) && p.hoy.slice(0, 10) > (p.resolverHasta as string).slice(0, 10)

// --- Valoración ajustada (D.3.REC.4) ---------------------------------------------------------------------------

export interface CompetenciaAjuste {
  id: number
  nombre: string
  tipo: TipoCompetencia
  /** Peso relativo en el protocolo. */
  peso: number
  /** Puntaje registrado (el anterior). */
  puntaje: number | null
}

export interface ValoracionAjuste {
  id: number
  nombre: string
  /** Peso de la valoración en la calificación final (%). */
  peso: number
  competencias: CompetenciaAjuste[]
}

/** Puntajes nuevos por valoración y competencia; lo que no viene queda como estaba. null o NaN = sin escribir. */
export type PuntajesAjustados = Record<number, Record<number, number | null>>

export interface VistaPreviaAjuste {
  /** Calificación de cada valoración antes y después (con decimales). */
  valoraciones: { id: number; nombre: string; antes: number | null; despues: number | null; ajustada: boolean }[]
  finalAntes: number | null
  finalDespues: number | null
  nivelAntes: NivelDesempeno | null
  nivelDespues: NivelDesempeno | null
}

const puntajeNuevo = (ajustados: PuntajesAjustados, valoracionId: number, c: CompetenciaAjuste) => {
  const propios = ajustados[valoracionId]
  if (!propios || !(c.id in propios)) return c.puntaje
  const p = propios[c.id]
  return p == null || Number.isNaN(p) ? null : p
}

const calificacion = (competencias: { tipo: TipoCompetencia; peso: number; puntaje: number | null }[]) =>
  calcularValoracion(competencias.map((c) => ({ tipo: c.tipo, peso: c.peso, puntaje: c.puntaje }))).calificacion

/**
 * Antes → después de la valoración ajustada (D.3.REC.4: «69,9 → 74,4», «73 → 76», «Satisfactorio → Satisfactorio»):
 * la calificación de cada valoración, la final y el nivel, recalculados con las reglas de la ficha (Regla 5). Una
 * valoración sin ajustes queda igual. Con un puntaje sin escribir, lo que depende de él queda en null.
 */
export function vistaPreviaAjuste(valoraciones: ValoracionAjuste[], ajustados: PuntajesAjustados): VistaPreviaAjuste {
  const filas = valoraciones.map((v) => {
    const despues = v.competencias.map((c) => ({ ...c, puntaje: puntajeNuevo(ajustados, v.id, c) }))
    return {
      id: v.id,
      nombre: v.nombre,
      antes: calificacion(v.competencias),
      despues: calificacion(despues),
      ajustada: despues.some((c, i) => c.puntaje !== v.competencias[i].puntaje),
    }
  })
  const finalAntes = calificacionFinal(valoraciones.map((v, i) => ({ peso: v.peso, calificacion: filas[i].antes })))
  const finalDespues = calificacionFinal(valoraciones.map((v, i) => ({ peso: v.peso, calificacion: filas[i].despues })))
  return { valoraciones: filas, finalAntes, finalDespues, nivelAntes: nivelDe(finalAntes), nivelDespues: nivelDe(finalDespues) }
}

export interface AjusteEscrito {
  valoracionId: number
  competencias: { id: number; puntaje: number | null; sustento: string }[]
}

export interface ProblemaAjuste {
  mensaje: string
  /** Dónde va el error: el ajuste y la competencia (índices de `ajustes`), o null si es del conjunto. */
  ajuste: number | null
  competencia: number | null
  campo: "puntaje" | "sustento" | null
}

/**
 * Problemas de la valoración ajustada que impiden resolver (D.3.REC.4), en el orden en que se muestran: de una a tres
 * valoraciones, puntajes de 1 a 100, sustento (20 a 1000) en cada competencia que cambia y al menos un cambio (con los
 * mismos puntajes, la decisión es «Confirma la evaluación»). `valoraciones` trae los puntajes anteriores.
 */
export function problemasAjuste(valoraciones: ValoracionAjuste[], ajustes: AjusteEscrito[]): ProblemaAjuste[] {
  const problemas: ProblemaAjuste[] = []
  const general = (mensaje: string) => problemas.push({ mensaje, ajuste: null, competencia: null, campo: null })
  if (!ajustes.length || ajustes.length > MAX_VALORACIONES_AJUSTE) {
    general(`Elija de una a ${MAX_VALORACIONES_AJUSTE} valoraciones para ajustar.`)
    return problemas
  }
  let cambios = 0
  ajustes.forEach((a, i) => {
    const v = valoraciones.find((x) => x.id === a.valoracionId)
    if (!v) {
      general("Elija valoraciones registradas del ciclo.")
      return
    }
    a.competencias.forEach((c, j) => {
      const anterior = v.competencias.find((x) => x.id === c.id)
      if (!anterior) return
      const nombre = anterior.nombre
      if (!puntajeValido(c.puntaje)) {
        problemas.push({ mensaje: `El puntaje ajustado de ${nombre} va de 1 a 100.`, ajuste: i, competencia: j, campo: "puntaje" })
        return
      }
      if (c.puntaje === anterior.puntaje) return
      cambios++
      const largo = c.sustento.trim().length
      if (largo < SUSTENTO_AJUSTE_MIN || largo > SUSTENTO_AJUSTE_MAX) {
        problemas.push({
          mensaje: largo
            ? `El sustento del ajuste de ${nombre} va de ${SUSTENTO_AJUSTE_MIN} a ${SUSTENTO_AJUSTE_MAX} caracteres.`
            : `Escriba el sustento del ajuste de ${nombre}.`,
          ajuste: i,
          competencia: j,
          campo: "sustento",
        })
      }
    })
  })
  if (!problemas.length && !cambios) general("Cambie al menos un puntaje: con los mismos puntajes, la decisión es «Confirma la evaluación».")
  return problemas
}

// --- Solicitudes sobre el evaluador (D.3.SOL.2) ----------------------------------------------------------------

/**
 * Problema de la decisión de una solicitud (D.3.SOL.2): Aceptada pide un evaluador sustituto que no sea el evaluador
 * anterior ni el evaluado; Rechazada no lleva sustituto (sigue el evaluador).
 */
export function problemaDecisionSolicitud(p: {
  decision: "ACEPTADA" | "RECHAZADA" | ""
  sustitutoId: number | null
  evaluadorAnteriorId: number | null
  evaluadoId: number
}): string | null {
  if (p.decision !== "ACEPTADA" && p.decision !== "RECHAZADA") return "Elija la decisión."
  if (p.decision === "RECHAZADA") return null
  if (!p.sustitutoId) return "Elija el evaluador sustituto."
  if (p.sustitutoId === p.evaluadorAnteriorId) return "El evaluador sustituto no puede ser el evaluador anterior."
  if (p.sustitutoId === p.evaluadoId) return "El evaluador sustituto no puede ser el evaluado."
  return null
}
