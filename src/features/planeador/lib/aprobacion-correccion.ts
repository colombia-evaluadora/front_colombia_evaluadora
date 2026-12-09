import type { NotaCriterio } from "@/features/planeador/api/types/calificacion"
import type { NotaSolicitud, SolicitudEstudiante, ValorSolicitud } from "@/features/planeador/api/types/aprobacion"
import { notasDeResultado } from "@/features/planeador/api/query/use-calificaciones-query"
import { formatoNotaUnDecimal } from "@/features/planeador/lib/formato-resultados"

export interface ColumnaComparable {
  titulo: string
  criterioId: number
  etiquetaValor: (nota: NotaCriterio | undefined) => string
}

export interface CeldaComparada {
  criterioId: number
  nuevo: string
  anterior: string
  cambio: boolean
}

export const SIN_RESULTADO = "Sin resultado"

/** «70 % · 7,0»; con escala cualitativa, la valoración en lugar de la nota. */
export function etiquetaTotal(n: Partial<NotaSolicitud> | null | undefined): string {
  if (!n) return "—"
  const nota = n.nota != null ? formatoNotaUnDecimal(n.nota) : n.valoracion
  if (n.porcentaje == null) return nota ?? "—"
  if (nota == null) return `${n.porcentaje} %`
  return nota ? `${n.porcentaje} % · ${nota}` : `${n.porcentaje} %`
}

/** Nota con un decimal, o la valoración / porcentaje si la escala no es numérica. */
export function etiquetaNota(n: NotaSolicitud | null | undefined): string {
  if (!n) return "—"
  if (n.nota != null) return formatoNotaUnDecimal(n.nota)
  return n.valoracion ?? (n.porcentaje != null ? `${n.porcentaje} %` : "—")
}

/** Sin `resultado` en la propuesta no hay criterios que comparar: solo cambia el total. */
export function compararCriterios(
  columnas: ColumnaComparable[],
  anterior: ValorSolicitud | null,
  propuesto: ValorSolicitud | null,
): CeldaComparada[] | null {
  const eliminar = propuesto?.eliminar === true
  if (!eliminar && !propuesto?.resultado) return null
  const antes = notasDeResultado(anterior?.resultado?.detalle)
  const despues = notasDeResultado(propuesto?.resultado?.detalle)
  return columnas.map((c) => {
    const previo = c.etiquetaValor(antes.find((n) => n.criterioId === c.criterioId))
    const nuevo = eliminar ? SIN_RESULTADO : c.etiquetaValor(despues.find((n) => n.criterioId === c.criterioId))
    return { criterioId: c.criterioId, nuevo, anterior: previo, cambio: previo !== nuevo }
  })
}

/** El total que quedaría al aprobar. */
export function etiquetaTotalPropuesto(propuesto: ValorSolicitud | null): string {
  return propuesto?.eliminar === true ? SIN_RESULTADO : etiquetaTotal(propuesto)
}

export function totalCambia(s: Pick<SolicitudEstudiante, "anterior" | "propuesto">): boolean {
  return etiquetaTotal(s.anterior) !== etiquetaTotalPropuesto(s.propuesto)
}

/** Lo que cambió, para decirlo en el diálogo de rechazo: el criterio si lo hay, si no el total. */
export function resumenCambio(
  columnas: ColumnaComparable[],
  s: Pick<SolicitudEstudiante, "anterior" | "propuesto">,
): { criterio: string | null; anterior: string; nuevo: string } {
  const celdas = compararCriterios(columnas, s.anterior, s.propuesto)
  const cambiada = celdas?.find((c) => c.cambio)
  if (cambiada) {
    const columna = columnas.find((c) => c.criterioId === cambiada.criterioId)
    return { criterio: columna?.titulo ?? null, anterior: cambiada.anterior, nuevo: cambiada.nuevo }
  }
  return { criterio: null, anterior: etiquetaTotal(s.anterior), nuevo: etiquetaTotalPropuesto(s.propuesto) }
}
