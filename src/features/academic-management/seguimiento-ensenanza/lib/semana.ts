import { toDateOnly } from "@/features/academic-management/commons/utils/fechas"

/** Lunes y domingo (`yyyy-MM-dd`) de la semana que contiene a `hoy`. */
export function semanaEnCurso(hoy: Date = new Date()): { desde: string; hasta: string } {
  const diasDesdeLunes = (hoy.getDay() + 6) % 7
  const lunes = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - diasDesdeLunes)
  const domingo = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 6)
  return { desde: toDateOnly(lunes), hasta: toDateOnly(domingo) }
}

/** Sin fechas, la semana en curso; con una sola, esa fecha hace de rango de un día. */
export function rangoEfectivo(desde: string, hasta: string, hoy: Date = new Date()): { desde: string; hasta: string } {
  if (!desde && !hasta) return semanaEnCurso(hoy)
  return { desde: desde || hasta, hasta: hasta || desde }
}

/** `dd/MM/yyyy` →`yyyy-MM-dd`; `undefined` si no es una fecha real. */
export function fechaEscrita(texto: string): string | undefined {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(texto.trim())
  if (!m) return undefined
  const [dia, mes, anio] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const fecha = new Date(anio, mes - 1, dia)
  const valida = fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia
  return valida ? toDateOnly(fecha) : undefined
}
