import type { GraficaTarjeta } from "@/features/inicio/api/types/inicio"

/** «Semana 3: Tipo II menos de 5»: las cifras que el back reserva (null con etiqueta en su categoría, GE 3.7). */
export function cifrasReservadas(grafica: Pick<GraficaTarjeta, "categorias" | "series" | "valores" | "etiquetas">): string[] {
  return grafica.categorias.flatMap((categoria, i) => {
    const etiqueta = grafica.etiquetas?.[i]
    if (!etiqueta) return []
    const series = grafica.series.filter((_, j) => grafica.valores[i]?.[j] == null).map((s) => s.nombre)
    return series.length > 0 ? [`${categoria}: ${series.join(" y ")} ${etiqueta}`] : []
  })
}
