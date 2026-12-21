/** Un DATE de Postgres llega como medianoche UTC (`2026-12-10T00:00:00.000Z`) y en JSONB como `2026-12-10`. */
const DATE_CON_HORA = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0+)?Z$/

/** Deja los DATE como `AAAA-MM-DD`: el módulo compara fechas como texto y las pone como límite de los calendarios. */
export function sinHoraEnFechas<T>(valor: T): T {
  if (typeof valor === "string") return valor.replace(DATE_CON_HORA, "$1") as T
  if (Array.isArray(valor)) return valor.map(sinHoraEnFechas) as T
  if (valor && Object.getPrototypeOf(valor) === Object.prototype) {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, sinHoraEnFechas(v)])) as T
  }
  return valor
}
