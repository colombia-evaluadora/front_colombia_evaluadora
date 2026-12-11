/**
 * Reglas de los participantes del ciclo (informe, Sección 9; guía D.1.PAR.3): meses acumulados, tipo de evaluado y
 * elegibilidad a partir de los períodos de servicio del año. El back las calcula y es lo que vale (Regla 5); el
 * formulario las usa para validar los períodos y el mock, para responder como lo haría el back.
 */
import type { PeriodoServicio, TipoEvaluado } from "@/features/evaluacion-desempeno/api/types"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"

export const MAXIMO_PERIODOS = 6
/** Meses mínimos de servicio en el año para ser evaluado («No cumple tres meses de servicio»). */
export const MESES_MINIMOS = 3
/** Única condición de vinculación que se evalúa en el ciclo anual: el período de prueba tiene su propia evaluación. */
export const CONDICION_EVALUABLE = "PROPIEDAD_CARRERA"
export const MOTIVO_MIN = 10
export const MOTIVO_MAX = 500

const DIA = 86_400_000
/** Duración media de un mes (365/12 días): 03/02 a 30/11 son 301 días = 9,9 meses, como en D.1.PAR.3. */
const DIAS_POR_MES = 365 / 12

const aDia = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / DIA

/** Días de servicio de un período, contando el primero y el último. */
export const diasPeriodo = (p: Pick<PeriodoServicio, "inicio" | "fin">) => aDia(p.fin) - aDia(p.inicio) + 1

const completo = (p: Partial<PeriodoServicio>): p is PeriodoServicio => Boolean(p.inicio && p.fin && p.tipo) && p.fin! >= p.inicio!

/** Días distintos con servicio (los cruces cuentan una vez). */
function diasServidos(periodos: PeriodoServicio[]) {
  const tramos = periodos.map((p) => [aDia(p.inicio), aDia(p.fin)] as const).sort((a, b) => a[0] - b[0])
  let total = 0
  let hasta = -Infinity
  for (const [desde, fin] of tramos) {
    if (fin <= hasta) continue
    total += fin - Math.max(desde, hasta + 1) + 1
    hasta = fin
  }
  return total
}

/** Meses acumulados en el año, con un decimal (9,9). */
export function mesesAcumulados(periodos: Partial<PeriodoServicio>[]): number {
  const validos = periodos.filter(completo)
  if (!validos.length) return 0
  return Math.round((diasServidos(validos) / DIAS_POR_MES) * 10) / 10
}

/**
 * Tipo de evaluado: el del cargo con más días de servicio en el año; si empatan, el del período más reciente
 * (propuesta del front: la guía solo dice que se calcula).
 */
export function tipoEvaluadoDe(periodos: Partial<PeriodoServicio>[]): TipoEvaluado | null {
  const validos = periodos.filter(completo)
  if (!validos.length) return null
  const dias = new Map<TipoEvaluado, { dias: number; ultimo: string }>()
  for (const p of validos) {
    const actual = dias.get(p.tipo) ?? { dias: 0, ultimo: "" }
    dias.set(p.tipo, { dias: actual.dias + diasPeriodo(p), ultimo: p.fin > actual.ultimo ? p.fin : actual.ultimo })
  }
  return [...dias.entries()].sort((a, b) => b[1].dias - a[1].dias || b[1].ultimo.localeCompare(a[1].ultimo))[0][0]
}

/** Elegible: en propiedad y en carrera y con al menos tres meses de servicio en el año. */
export const esElegible = (meses: number, condicion: string | null | undefined) =>
  condicion === CONDICION_EVALUABLE && meses >= MESES_MINIMOS

/** Todo el cálculo de la vista previa de Agregar participante. */
export function calcularParticipante(periodos: Partial<PeriodoServicio>[], condicion: string | null | undefined) {
  const meses = mesesAcumulados(periodos)
  return { tipoEvaluado: tipoEvaluadoDe(periodos), mesesAcumulados: meses, elegible: esElegible(meses, condicion) }
}

export type ErroresPeriodo = Partial<Record<"inicio" | "fin" | "tipo", string>>

/**
 * Errores de cada período del constructor: obligatorios, dentro del año escolar del ciclo (`rango`, lo manda el
 * detalle del ciclo), fin no anterior al inicio y sin cruzarse con otro período. Uno por período (vacío si está bien).
 */
export function validarPeriodos(periodos: Partial<PeriodoServicio>[], rango: { desde: string; hasta: string }): ErroresPeriodo[] {
  const { desde, hasta } = rango
  const fuera = `Debe estar entre el ${fecha(desde)} y el ${fecha(hasta)}.`
  return periodos.map((p, i) => {
    const e: ErroresPeriodo = {}
    if (!p.inicio) e.inicio = "La fecha de inicio es obligatoria."
    else if (p.inicio < desde || p.inicio > hasta) e.inicio = fuera
    if (!p.fin) e.fin = "La fecha de fin es obligatoria."
    else if (p.fin < desde || p.fin > hasta) e.fin = fuera
    else if (p.inicio && p.fin < p.inicio) e.fin = "La fecha de fin no puede ser anterior a la de inicio."
    if (!p.tipo) e.tipo = "El tipo de evaluado es obligatorio."
    if (!e.inicio && !e.fin && p.inicio && p.fin) {
      const cruce = periodos.findIndex((o, j) => j !== i && o.inicio && o.fin && o.inicio <= p.fin! && p.inicio! <= o.fin)
      if (cruce >= 0) e.inicio = `Se cruza con el período ${cruce + 1}.`
    }
    return e
  })
}

/** Estados en los que la evaluación sigue su curso (para el cierre y la reapertura del ciclo). */
export const ESTADOS_SIN_TERMINAR = ["EN_SEGUIMIENTO", "VALORADA", "NOTIFICADA", "EN_RECURSO"] as const
