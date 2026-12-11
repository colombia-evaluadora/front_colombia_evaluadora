import type { CriterioValoracion } from "@/features/comunicaciones/procesos/api/procesos"

/**
 * Total de un evaluador para una candidatura (M.4.COM.1): Σ (puntaje / puntaje máximo × peso), en escala
 * 0-100, con redondeo matemático a 2 decimales (el servidor calcula igual con HALF_UP). null mientras falte
 * algún puntaje o el criterio no tenga puntaje máximo.
 */
export function totalValoracion(puntajes: (string | number | null | undefined)[], criterios: CriterioValoracion[]): number | null {
  if (criterios.length === 0 || puntajes.length !== criterios.length) return null
  let suma = 0
  for (let i = 0; i < criterios.length; i++) {
    const p = puntajes[i]
    const maximo = criterios[i].puntajeMaximo
    if (p == null || p === "" || !maximo || maximo <= 0) return null
    suma += (Number(p) / maximo) * criterios[i].peso
  }
  return redondear2(Math.min(suma, 100))
}

/** Redondeo matemático (mitad hacia arriba) a 2 decimales, sin el error de coma flotante de 1.005. */
export function redondear2(n: number) {
  return Math.round(Number(`${n.toFixed(10)}e2`)) / 100
}

/** «74,5» → «74,50»: dos decimales con coma decimal; «—» sin total. */
export function formatoTotal(total: number | null | undefined) {
  if (total == null) return "—"
  return total.toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
