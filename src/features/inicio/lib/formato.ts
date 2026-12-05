import type { CifraTarjeta } from "@/features/inicio/api/types/inicio"

const ENTERO = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 })
const DECIMAL = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** Toda cantidad de 1.000 o más lleva punto de miles (Guía, Sección 24). */
export const formatCantidad = (n: number) => ENTERO.format(n)

/** «88,6 %»; los enteros sin decimal («93 %»), como en el prototipo. */
export const formatPorcentaje = (n: number) => `${Number.isInteger(n) ? ENTERO.format(n) : DECIMAL.format(n)} %`

export function formatCifra(cifra: Pick<CifraTarjeta, "valor" | "unidad" | "texto">) {
  if (cifra.texto) return cifra.texto
  if (cifra.valor == null) return "—"
  if (cifra.unidad === "PORCENTAJE") return formatPorcentaje(cifra.valor)
  if (cifra.unidad === "DIAS") return `${formatCantidad(cifra.valor)} ${cifra.valor === 1 ? "día" : "días"}`
  return formatCantidad(cifra.valor)
}

/** Valor de una celda o barra: porcentaje si la serie lo es, si no cantidad. */
export const formatValor = (n: number | null, porcentaje = false) =>
  n == null ? "—" : porcentaje ? formatPorcentaje(n) : formatCantidad(n)

/** Saludo según la hora local («Buenos días, Camila»). */
export function saludo(nombre: string, ahora = new Date()) {
  const h = ahora.getHours()
  return `${h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"}, ${nombre}`
}
