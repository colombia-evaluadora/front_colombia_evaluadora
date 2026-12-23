"use no memo"

import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import type { PerfilTipoActividad } from "@/features/portal/academico/api/types"

const CONFIG = { promedio: { label: "Promedio", color: "var(--primary)" } } satisfies ChartConfig

/** Radar con un eje por tipo de actividad, de 0 a la nota máxima del establecimiento. */
export function RadarTipos({ perfil, notaMaxima }: { perfil: PerfilTipoActividad[]; notaMaxima: number }) {
  return (
    <ChartContainer config={CONFIG} className="mx-auto aspect-square h-80 w-full max-w-none">
      <RadarChart data={perfil} outerRadius="75%">
        <ChartTooltip content={<ChartTooltipContent />} />
        <PolarGrid />
        <PolarAngleAxis dataKey="tipo" tick={{ fontSize: 12 }} />
        <PolarRadiusAxis domain={[0, notaMaxima]} tickCount={5} tick={{ fontSize: 11 }} axisLine={false} />
        <Radar dataKey="promedio" stroke="var(--color-promedio)" fill="var(--color-promedio)" fillOpacity={0.25} />
      </RadarChart>
    </ChartContainer>
  )
}
