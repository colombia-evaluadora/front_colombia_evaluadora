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

const formatoHora = (iso: string) => {
  const fecha = parseISO(iso)
  return `${format(fecha, "h:mm")} ${fecha.getHours() < 12 ? "a. m." : "p. m."}`
}

/** «10/05/2027 – 14/05/2027», o «27/05/2027 · 7:00 a. m. – 3:00 p. m.» cuando la etapa lleva hora. */
export function formatoRango(desde: string, hasta: string | null) {
  if (!desde.includes("T")) return hasta ? `${formatoFecha(desde)} – ${formatoFecha(hasta)}` : formatoFecha(desde)
  const inicio = `${formatoFecha(desde)} · ${formatoHora(desde)}`
  if (!hasta) return inicio
  const mismoDia = desde.slice(0, 10) === hasta.slice(0, 10)
  return `${inicio} – ${mismoDia ? formatoHora(hasta) : `${formatoFecha(hasta)} · ${formatoHora(hasta)}`}`
}
