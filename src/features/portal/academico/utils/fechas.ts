import type { PeriodoPortal, ResultadoAgenda } from "@/features/portal/academico/api/types"

const partes = (fecha: string) => {
  const [anio, mes, dia] = fecha.slice(0, 10).split("-")
  return { anio, mes, dia }
}

/** «12/05». */
export function fechaDiaMes(fecha: string) {
  const { mes, dia } = partes(fecha)
  return `${dia}/${mes}`
}

/** «12/05/2027». */
export function fechaCompleta(fecha: string) {
  const { anio, mes, dia } = partes(fecha)
  return `${dia}/${mes}/${anio}`
}

/** Cierre de una actividad en Próximas: «Cierra hoy, 12/05», «Cierra el 14/05» o «Del 17/05 al 21/05» si aún no empieza. */
export function rotuloCierre(fechaInicio: string, fechaCierre: string, hoy: string) {
  if (fechaCierre === hoy) return `Cierra hoy, ${fechaDiaMes(fechaCierre)}`
  if (fechaInicio > hoy && fechaInicio !== fechaCierre)
    return `Del ${fechaDiaMes(fechaInicio)} al ${fechaDiaMes(fechaCierre)}`
  return `Cierra el ${fechaDiaMes(fechaCierre)}`
}

/** «Período 1 · 18/01 al 02/04/2027». */
export function rotuloPeriodo(periodo: Pick<PeriodoPortal, "nombre" | "desde" | "hasta">) {
  return `${periodo.nombre} · ${fechaDiaMes(periodo.desde)} al ${fechaCompleta(periodo.hasta)}`
}

/** Nota con la coma decimal del establecimiento: `8,4`. */
export function formatoNota(nota: number | null | undefined, decimales: number) {
  return nota == null ? "" : nota.toFixed(decimales).replace(".", ",")
}

/** Regla 70: con recuperación se ve «nota original / resultado». */
export function resultadoConRecuperacion(
  fila: Pick<ResultadoAgenda, "resultado" | "resultadoOriginal">,
  decimales: number,
) {
  const vigente = formatoNota(fila.resultado, decimales)
  return fila.resultadoOriginal == null
    ? vigente
    : `${formatoNota(fila.resultadoOriginal, decimales)} / ${vigente}`
}
