import type {
  InstrumentoActividad,
  InstrumentoCotejoItem,
  InstrumentoCriterio,
  InstrumentoEscala,
  InstrumentoNivel,
} from "@/features/planeador/api/types/planilla"
import type { NotaCriterio } from "@/features/planeador/api/types/calificacion"

export function setNota(
  value: NotaCriterio[],
  criterioId: number,
  valor: number,
  nivelId?: number,
): NotaCriterio[] {
  return [...value.filter((n) => n.criterioId !== criterioId), { criterioId, valor, nivelId }]
}

export function quitarNota(value: NotaCriterio[], criterioId: number): NotaCriterio[] {
  return value.filter((n) => n.criterioId !== criterioId)
}

export function notaDe(value: NotaCriterio[], criterioId: number): NotaCriterio | undefined {
  return value.find((n) => n.criterioId === criterioId)
}

/**
 * Los "criterios generales" de una escala son texto plano separado por
 * coma (`TACTIVIDAD_ESCALA.CRITERIOS_GENERALES`, sin PK propio — pedido
 * explícito, no se promovió a una tabla). El backend (V472,
 * `fn_actividad_nota_calificar_escala_criterios`) deriva "cuántos criterios
 * tiene la escala" partiendo ese MISMO string, sin filtrar vacíos — acá se
 * hace exactamente igual para que la cuenta de los dos lados coincida
 * siempre (un string con comas dobles/consecutivas cuenta los huecos como
 * criterios "sin nombre", no los descarta).
 */
export function splitCriteriosGenerales(criteriosGenerales: string | null | undefined): string[] {
  return criteriosGenerales ? criteriosGenerales.split(",") : []
}

/** Un criterio de la escala listo para calificar, sea de la escala por criterio o de la anterior. */
export interface CriterioEscalaCalificable {
  nombre: string
  niveles: InstrumentoNivel[]
  valorMin: number | null
  valorMax: number | null
}

/**
 * Criterios a calificar de una escala, en el orden del `criterioIndex` que espera el
 * backend. Escala por criterio (Reglas 40-42): cada uno con sus niveles o su rango.
 * Escala anterior: los tramos de `criteriosGenerales` (al menos uno) compartiendo los
 * niveles y el rango de toda la escala.
 */
export function criteriosDeEscala(escala: InstrumentoEscala): CriterioEscalaCalificable[] {
  if (escala.criterios?.length) {
    return escala.criterios.map((c) => ({
      nombre: c.nombre,
      niveles: c.niveles ?? [],
      valorMin: c.valorMin ?? null,
      valorMax: c.valorMax ?? null,
    }))
  }
  const nombres = splitCriteriosGenerales(escala.criteriosGenerales)
  return (nombres.length > 0 ? nombres : [""]).map((nombre) => ({
    nombre: nombre.trim(),
    niveles: escala.niveles ?? [],
    valorMin: escala.valorMin ?? null,
    valorMax: escala.valorMax ?? null,
  }))
}

/** Cualitativa si el código lo dice o si algún criterio trae niveles. */
export function escalaEsCualitativa(escala: InstrumentoEscala): boolean {
  if (escala.tipoEscalaValor) return String(escala.tipoEscalaValor).trim().toUpperCase() === "CUALITATIVA"
  return criteriosDeEscala(escala).some((c) => c.niveles.length > 0)
}

/**
 * "Otro (personalizado)" con método de valoración configurado (V240/V241)
 * se califica EXACTAMENTE igual que su instrumento equivalente directo — el
 * backend (`fn_actividad_nota_calificar`) resuelve el método y despacha al
 * MISMO `fn_actividad_nota_calificar_rubrica/_cotejo/_escala`, con el MISMO
 * payload. Confirmado real contra producción: `GET .../instrumento` de un
 * "Otro" con método "Escala de valoración" trae
 * `definicion.metodoValoracionValor` + `definicion.definicion` con la MISMA
 * forma que traería la escala si fuera el instrumento directo.
 *
 * Esta función unifica los dos caminos (directo vs. "Otro" con método) en
 * un solo tipo, para que el resto del archivo (y `buildCalificarCeldaInput`/
 * `buildBulkInputs`) no tengan que repetir el `if (instrumento === "OTRO")`
 * en cada rama. Antes de esto, "Otro" SIEMPRE caía al campo numérico plano
 * sin importar el método configurado — perdiendo la rúbrica/lista de
 * cotejo/escala real definida debajo (reportado en vivo).
 */
export type InstrumentoEfectivo =
  | { tipo: "RUBRICA"; definicion: InstrumentoCriterio[] }
  | { tipo: "LISTA_COTEJO"; definicion: InstrumentoCotejoItem[] }
  | { tipo: "ESCALA_VALORACION"; definicion: InstrumentoEscala }
  /** "Otro" sin método configurado (texto libre real): sigue siendo un
   *  porcentaje manual, no hay estructura que mostrar. */
  | { tipo: "VALOR_NUMERICO" }
  | { tipo: null }

/** Bulk soportado por el backend real: RUBRICA/LISTA_COTEJO siempre;
 *  ESCALA_VALORACION siempre (`calificar-bulk/escala` acepta `PK_NIVEL`/
 *  `VALOR_NUMERICO` con 0-1 criterio, o `CRITERIOS` — un valor por criterio,
 *  igual para todos los estudiantes — con 2+, desde V484). Solo
 *  VALOR_NUMERICO ("Otro" sin método) se queda sin endpoint de bulk. */
export function instrumentoSinBulk(efectivo: InstrumentoEfectivo): boolean {
  return efectivo.tipo === "VALOR_NUMERICO"
}

export function resolverInstrumentoEfectivo(
  instrumento: InstrumentoActividad | undefined,
): InstrumentoEfectivo {
  if (!instrumento || !instrumento.instrumento) return { tipo: null }
  const sinDefinicion: InstrumentoEfectivo = { tipo: "VALOR_NUMERICO" }
  if (instrumento.instrumento === "OTRO") {
    const d = instrumento.definicion
    if (!d?.definicion) return sinDefinicion
    if (d.metodoValoracionValor === "RUBRICA") return { tipo: "RUBRICA", definicion: d.definicion }
    if (d.metodoValoracionValor === "LISTA_COTEJO") return { tipo: "LISTA_COTEJO", definicion: d.definicion }
    if (d.metodoValoracionValor === "ESCALA_VALORACION") return { tipo: "ESCALA_VALORACION", definicion: d.definicion }
    return sinDefinicion
  }
  if (!instrumento.definicion) return sinDefinicion
  if (instrumento.instrumento === "RUBRICA") return { tipo: "RUBRICA", definicion: instrumento.definicion }
  if (instrumento.instrumento === "LISTA_COTEJO") return { tipo: "LISTA_COTEJO", definicion: instrumento.definicion }
  if (instrumento.instrumento === "ESCALA_VALORACION") return { tipo: "ESCALA_VALORACION", definicion: instrumento.definicion }
  return { tipo: null }
}


export function instrumentoCompletitud(
  instrumento: InstrumentoActividad | undefined,
  value: NotaCriterio[],
): { completo: boolean; mensaje?: string } {
  if (!instrumento || !instrumento.instrumento) {
    return { completo: false, mensaje: "Esta actividad todavía no tiene instrumento definido." }
  }
  const efectivo = resolverInstrumentoEfectivo(instrumento)
  if (efectivo.tipo === "RUBRICA") {
    const total = efectivo.definicion.length
    const criteriosActivos = new Set(efectivo.definicion.map((c) => c.pk))
    const cubiertos = value.filter((n) => n.nivelId != null && criteriosActivos.has(n.criterioId)).length
    if (total === 0) return { completo: false, mensaje: "La rúbrica no tiene criterios activos." }
    if (cubiertos < total) {
      return {
        completo: false,
        mensaje: `Faltan ${total - cubiertos} de ${total} criterio(s) por calificar.`,
      }
    }
    return { completo: true }
  }
  if (efectivo.tipo === "ESCALA_VALORACION") {
    const criterios = criteriosDeEscala(efectivo.definicion)
    if (criterios.length > 1) {
      const cubiertos = value.filter(
        (n) => n.criterioId < criterios.length && (n.nivelId != null || n.valor != null),
      ).length
      if (cubiertos < criterios.length) {
        return {
          completo: false,
          mensaje: `Faltan ${criterios.length - cubiertos} de ${criterios.length} criterio(s) por calificar.`,
        }
      }
      return { completo: true }
    }
  }
  return { completo: value.length > 0 }
}
