"use no memo"

import { Area, AreaChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"

import type { GraficaTarjeta } from "@/features/inicio/api/types/inicio"
import { Leyenda } from "@/features/inicio/components/graficas/barras-horizontales"
import { colorSerie } from "@/features/inicio/lib/colores"

/**
 * Tendencia del patrón 2: línea para porcentajes, tasas o varias series; área para una serie de conteos, que
 * parte siempre de cero (la línea ajusta su escala al rango de los datos).
 */
export function Tendencia({ grafica, alto = "h-28" }: { grafica: GraficaTarjeta; alto?: string }) {
  const config = Object.fromEntries(
    grafica.series.map((s) => [s.id, { label: s.nombre, color: colorSerie(s, grafica.series) }]),
  ) satisfies ChartConfig
  const datos = grafica.categorias.map((categoria, i) => ({
    categoria,
    ...Object.fromEntries(grafica.series.map((s, j) => [s.id, grafica.valores[i]?.[j] ?? null])),
  }))
  const area = grafica.tipo === "AREA"
  // Con una sola serie, la línea lleva un relleno suave que se desvanece hacia abajo (profundidad sin adornos).
  const conRelleno = area || grafica.series.length === 1
  const ultimo = grafica.categorias.length - 1
  // Puntos: el último resaltado (más grande, con anillo del fondo); los demás, discretos.
  const punto = (id: string) =>
    function Punto(props: { cx?: number; cy?: number; index?: number }) {
      const { cx, cy, index } = props
      if (cx == null || cy == null) return <g />
      const final = index === ultimo
      return (
        <circle
          cx={cx}
          cy={cy}
          r={final ? 5 : 3}
          fill={final ? `var(--color-${id})` : "var(--card)"}
          stroke={final ? "var(--card)" : `var(--color-${id})`}
          strokeWidth={2}
        />
      )
    }
  const degradados = (
    <defs>
      {grafica.series.map((s) => (
        <linearGradient key={s.id} id={`relleno-${s.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={`var(--color-${s.id})`} stopOpacity={0.3} />
          <stop offset="100%" stopColor={`var(--color-${s.id})`} stopOpacity={0} />
        </linearGradient>
      ))}
    </defs>
  )
  const ejeX = (
    <XAxis dataKey="categoria" tickLine={false} axisLine={false} interval="preserveStartEnd" tick={{ fontSize: 12 }} />
  )
  const ejeY = <YAxis hide domain={area ? [0, "auto"] : ["auto", grafica.maximo ?? "auto"]} />
  const tooltip = <ChartTooltip cursor={false} content={<ChartTooltipContent />} />

  return (
    <div className="flex flex-col gap-1">
      {grafica.series.length > 1 && <Leyenda grafica={grafica} />}
      <ChartContainer config={config} className={`${alto} aspect-auto w-full`}>
        {area ? (
          <AreaChart data={datos} margin={{ left: 6, right: 6, top: 6 }}>
            {degradados}
            <CartesianGrid vertical={false} />
            {ejeX}
            {ejeY}
            {tooltip}
            {grafica.series.map((s) => (
              <Area
                key={s.id}
                dataKey={s.id}
                type="monotone"
                stroke={`var(--color-${s.id})`}
                strokeWidth={2}
                fill={`url(#relleno-${s.id})`}
                dot={punto(s.id)}
              />
            ))}
          </AreaChart>
        ) : conRelleno ? (
          // Línea de una serie: misma escala ajustada al rango, con el relleno suave debajo.
          <AreaChart data={datos} margin={{ left: 6, right: 6, top: 6 }}>
            {degradados}
            <CartesianGrid vertical={false} />
            {ejeX}
            {ejeY}
            {tooltip}
            {grafica.series.map((s) => (
              <Area
                key={s.id}
                dataKey={s.id}
                type="monotone"
                baseValue="dataMin"
                stroke={`var(--color-${s.id})`}
                strokeWidth={2}
                fill={`url(#relleno-${s.id})`}
                dot={punto(s.id)}
              />
            ))}
          </AreaChart>
        ) : (
          <LineChart data={datos} margin={{ left: 6, right: 6, top: 6 }}>
            <CartesianGrid vertical={false} />
            {ejeX}
            {ejeY}
            {tooltip}
            {grafica.series.map((s) => (
              <Line key={s.id} dataKey={s.id} type="monotone" stroke={`var(--color-${s.id})`} strokeWidth={2} dot={punto(s.id)} />
            ))}
          </LineChart>
        )}
      </ChartContainer>
    </div>
  )
}
