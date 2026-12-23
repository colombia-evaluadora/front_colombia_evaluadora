import type { EstadoEvaluacion } from "@/features/evaluacion-desempeno/api/types"
import { redondear } from "@/features/evaluacion-desempeno/lib/valoracion"

/** `2026-01-15` → `15/01/2026`; vacío → «—». */
export function fecha(iso: string | null | undefined): string {
  if (!iso) return "—"
  const [anio, mes, dia] = iso.slice(0, 10).split("-")
  return `${dia}/${mes}/${anio}`
}

/** Rango de una etapa como en D.1.CIC.5: `03/02 – 28/02/2026` (el año va una vez si es el mismo). */
export function rangoFechas(inicio: string, fin: string): string {
  if (!inicio || !fin) return "—"
  const desde = fecha(inicio)
  return inicio.slice(0, 4) === fin.slice(0, 4) ? `${desde.slice(0, 5)} – ${fecha(fin)}` : `${desde} – ${fecha(fin)}`
}

/** Meses con un decimal y coma: `9,9`, `10,0`. */
export const meses = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? "—" : n.toFixed(1).replace(".", ","))

/** Documento con su tipo y puntos de mil: `CC 79.445.120` (los alfanuméricos van tal cual). */
export function documento(tipo: string | null | undefined, numero: string | null | undefined): string {
  if (!numero) return "—"
  const conPuntos = /^\d+$/.test(numero) ? numero.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : numero
  return tipo ? `${tipo} ${conPuntos}` : conPuntos
}

/** Plural de cada estado en las advertencias de Cerrar y Reabrir («Valoradas: 2», D.1.CIC.4). */
export const PLURAL_ESTADO: Record<EstadoEvaluacion, string> = {
  EN_SEGUIMIENTO: "En seguimiento",
  VALORADA: "Valoradas",
  NOTIFICADA: "Notificadas",
  EN_RECURSO: "En recurso",
  EN_FIRME: "En firme",
  EXCLUIDA: "Excluidas del ciclo",
  ANULADA: "Anuladas",
}

/** Número con `n` decimales y coma: `85` → `85,00` (promedios de la valoración, D.2.FIC.5); vacío → «—». */
export const decimales = (valor: number | null | undefined, n = 2) =>
  valor == null || Number.isNaN(valor) ? "—" : redondear(valor, n).toFixed(n).replace(".", ",")

/** `2026-11-28T09:12` → `28/11/2026 · 09:12` (D.2.FIC.7b); sin hora, solo la fecha. */
export function fechaHora(iso: string | null | undefined, separador = " · "): string {
  if (!iso) return "—"
  const hora = iso.length > 10 ? iso.slice(11, 16) : ""
  return hora ? `${fecha(iso)}${separador}${hora}` : fecha(iso)
}

/** Años de los ciclos para el filtro Ciclo (desde 2024, el más reciente primero). */
export const opcionesCiclo = () => {
  const actual = new Date().getFullYear()
  return Array.from({ length: Math.max(actual - 2023, 1) }, (_, i) => String(actual - i)).map((a) => ({ value: a, label: a }))
}
