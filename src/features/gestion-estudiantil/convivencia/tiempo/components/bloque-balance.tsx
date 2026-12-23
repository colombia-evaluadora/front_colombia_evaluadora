"use no memo"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { UsersThreeIcon } from "@/components/ui/icons"
import { EstadoVacio } from "@/components/estado-vacio"

import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from "@/components/ui/chart"

import type { BalanceGrupo } from "@/features/gestion-estudiantil/convivencia/tiempo/api/types"

const CONFIG = {
  negativas: { label: "Situaciones y anotaciones negativas", color: "var(--red)" },
  positivas: { label: "Anotaciones positivas y reconocimientos", color: "var(--green)" },
} satisfies ChartConfig

function TooltipBalance({ active, payload }: { active?: boolean; payload?: Array<{ payload: BalanceGrupo }> }) {
  const g = payload?.[0]?.payload
  if (!active || !g) return null
  const lineas: Array<[string, number]> = [
    ["Situaciones de convivencia", g.situaciones],
    ["Anotaciones negativas", g.anotaciones_negativas],
    ["Anotaciones positivas", g.anotaciones_positivas],
    ["Reconocimientos", g.reconocimientos],
  ]
  return (
    <div className="grid gap-1 rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <span className="font-medium">{g.grupo}</span>
      {lineas.map(([etiqueta, valor]) => (
        <span key={etiqueta} className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">{etiqueta}</span>
          <span className="tabular-nums">{valor}</span>
        </span>
      ))}
    </div>
  )
}

/** Balance por grupo: situaciones y anotaciones negativas frente a anotaciones positivas y reconocimientos. */
export function BloqueBalance({ filas }: { filas: BalanceGrupo[] }) {
  if (filas.length === 0) return <EstadoVacio icono={<UsersThreeIcon />}>Sin grupos para mostrar.</EstadoVacio>
  return (
    <ChartContainer config={CONFIG} className="aspect-auto w-full" style={{ height: Math.max(200, filas.length * 44 + 56) }}>
      <BarChart data={filas} layout="vertical" margin={{ left: 0, right: 16 }}>
        <CartesianGrid horizontal={false} />
        <YAxis dataKey="grupo" type="category" tickLine={false} axisLine={false} width={72} />
        <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
        <ChartTooltip cursor={false} content={<TooltipBalance />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="negativas" fill="var(--color-negativas)" radius={2} />
        <Bar dataKey="positivas" fill="var(--color-positivas)" radius={2} />
      </BarChart>
    </ChartContainer>
  )
}
