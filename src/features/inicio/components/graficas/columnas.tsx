"use no memo"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"

import type { GraficaTarjeta } from "@/features/inicio/api/types/inicio"
import { Leyenda } from "@/features/inicio/components/graficas/barras-horizontales"
import { colorSerie } from "@/features/inicio/lib/colores"
import { cifrasReservadas } from "@/features/inicio/lib/cifras-reservadas"

/**
 * Tendencia en columnas (patrón 2 con barras): una columna por periodo, apilada por serie si la gráfica lo pide
 * (p. ej. situaciones de convivencia por semana y tipo, Gestión Estudiantil 3.7).
 */
export function Columnas({ grafica, alto = "h-28" }: { grafica: GraficaTarjeta; alto?: string }) {
  const config = Object.fromEntries(
    grafica.series.map((s) => [s.id, { label: s.nombre, color: colorSerie(s, grafica.series) }]),
  ) satisfies ChartConfig
  const datos = grafica.categorias.map((categoria, i) => ({
    categoria,
    // Una cifra reservada llega null con su etiqueta: no se dibuja, y no es un 0.
    ...Object.fromEntries(grafica.series.map((s, j) => [s.id, grafica.valores[i]?.[j] ?? (grafica.etiquetas?.[i] ? null : 0)])),
  }))
  const apiladas = grafica.tipo === "BARRAS_APILADAS"
  const ultima = grafica.series.length - 1
  const reservadas = cifrasReservadas(grafica)

  return (
    <div className="flex flex-col gap-1">
      {grafica.series.length > 1 && <Leyenda grafica={grafica} />}
      <ChartContainer config={config} className={`${alto} aspect-auto w-full`}>
        <BarChart data={datos} margin={{ left: 6, right: 6, top: 6 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="categoria" tickLine={false} axisLine={false} interval="preserveStartEnd" tick={{ fontSize: 12 }} />
          <YAxis hide domain={[0, "auto"]} allowDecimals={false} />
          <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
          {grafica.series.map((s, i) => (
            <Bar
              key={s.id}
              dataKey={s.id}
              stackId={apiladas ? "total" : undefined}
              fill={`var(--color-${s.id})`}
              // Solo la parte de arriba de cada columna lleva las esquinas redondeadas.
              radius={!apiladas || i === ultima ? [3, 3, 0, 0] : 0}
            />
          ))}
        </BarChart>
      </ChartContainer>
      {reservadas.length > 0 && <p className="text-xs text-muted-foreground">{reservadas.join(" · ")}</p>}
    </div>
  )
}
