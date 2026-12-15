import { format, parseISO } from "date-fns"

export const formatoNumero = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 1 })
export const formatoPorcentaje = (n: number) => `${formatoNumero(n)} %`
export const formatoVotos = (votos: number, porcentaje: number) => `${formatoNumero(votos)} (${formatoPorcentaje(porcentaje)})`
export const formatoFecha = (iso: string) => format(parseISO(iso), "dd/MM/yyyy")

export function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("")
}

/** El plazo corre hasta el final del día indicado. */
export const plazoVigente = (hasta: string | null, ahora = new Date()) =>
  Boolean(hasta) && parseISO(`${hasta}T23:59:59`) >= ahora
