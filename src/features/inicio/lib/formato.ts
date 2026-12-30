import type { CifraTarjeta } from "@/features/inicio/api/types/inicio"

const ENTERO = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 })
const DECIMAL = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Toda cantidad de 1.000 o más lleva punto de miles (Guía, Sección 24). */
export const formatCantidad = (n: number) => (Number.isInteger(n) ? ENTERO : DECIMAL).format(n)

/** Promedio de valoraciones: siempre con un decimal («4,0»). */
export const formatPromedio = (n: number) => DECIMAL.format(n)

/** En barras, tablas y umbrales: «88,6 %»; los enteros sin decimal («93 %»), como en el prototipo. */
export const formatPorcentaje = (n: number) => `${Number.isInteger(n) ? ENTERO.format(n) : DECIMAL.format(n)} %`

/** La cifra de la tarjeta: los porcentajes siempre con un decimal («75,0 %»). */
export function formatCifra(cifra: Pick<CifraTarjeta, "valor" | "unidad" | "texto"> & { mensaje?: string | null }) {
  if (cifra.texto) return cifra.texto
  if (cifra.valor == null) return "—"
  if (cifra.unidad === "PORCENTAJE") return `${DECIMAL.format(cifra.valor)} %`
  if (cifra.unidad === "PROMEDIO") return formatPromedio(cifra.valor)
  // «12 · días hábiles para cerrar…»: la unidad ya la dice el mensaje.
  if (cifra.unidad === "DIAS" && /^días?\b/.test(cifra.mensaje ?? "")) return formatCantidad(cifra.valor)
  if (cifra.unidad === "DIAS") return `${formatCantidad(cifra.valor)} ${cifra.valor === 1 ? "día" : "días"}`
  return formatCantidad(cifra.valor)
}

/** Celda de las tablas (desglose y Ampliar): los porcentajes siempre con un decimal («97,0 %»), como el prototipo; el
 *  espacio no se parte, para que el «%» no baje solo a otra línea en columnas angostas. */
export const formatCelda = (n: number | null, porcentaje = false) =>
  n == null ? "—" : porcentaje ? `${DECIMAL.format(n)}\u00a0%` : formatCantidad(n)

/** Valor de una barra o un umbral: porcentaje si la serie lo es, si no cantidad. */
export const formatValor = (n: number | null, porcentaje = false) =>
  n == null ? "—" : porcentaje ? formatPorcentaje(n) : formatCantidad(n)

/** Saludo según la hora local («Buenos días, Camila»). */
export function saludo(nombre: string, ahora = new Date()) {
  const h = ahora.getHours()
  return `${h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"}, ${nombre}`
}
