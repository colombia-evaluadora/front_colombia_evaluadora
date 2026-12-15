/**
 * Fechas de la pantalla de Asistencia. Viven acá (y no dentro de la página)
 * porque "Preparar sin conexión" arma las MISMAS keys que la pantalla
 * (`features/offline/lib/prepare-tasks.ts`): una fecha distinta en un solo
 * dígito es otra key y, sin red, el dato no aparece.
 */

/** `yyyy-MM-dd` en hora local. */
export function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

/**
 * Fecha para el resumen de horas: el lunes de la semana del día, sin salir de su
 * mes. fn_asistencia_resumen_horas (V140) solo usa la fecha para el año, el mes
 * y la semana, así que cambiar de día dentro de la misma semana no la consulta de nuevo.
 */
export function fechaResumen(date: Date) {
  const lunes = new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7))
  return toIsoDate(lunes.getMonth() === date.getMonth() ? lunes : new Date(date.getFullYear(), date.getMonth(), 1))
}

/** «Martes 02/03/2027». */
export function fechaConDia(iso: string): string {
  const dia = new Date(`${iso}T00:00:00`).toLocaleDateString("es-CO", { weekday: "long" })
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`
}

/** Meses (año y mes 1-12) desde el de `inicio` (`yyyy-MM-dd`) hasta el de `hoy`, con un tope de `max` hacia atrás. */
export function mesesDesde(inicio: string, hoy: Date, max = 12): { anio: number; mes: number }[] {
  const [anioIni, mesIni] = inicio.split("-").map(Number)
  const total = (hoy.getFullYear() - anioIni) * 12 + (hoy.getMonth() + 1 - mesIni) + 1
  const cantidad = Math.min(Math.max(total, 1), max)
  return Array.from({ length: cantidad }, (_, i) => {
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - (cantidad - 1 - i), 1)
    return { anio: d.getFullYear(), mes: d.getMonth() + 1 }
  })
}

/** Las fechas de resumen distintas de un mes (una por semana), en orden. */
export function fechasResumenDelMes(anio: number, mes: number): string[] {
  const ultimo = new Date(anio, mes, 0).getDate()
  const fechas = new Set<string>()
  for (let dia = 1; dia <= ultimo; dia++) fechas.add(fechaResumen(new Date(anio, mes - 1, dia)))
  return [...fechas]
}
