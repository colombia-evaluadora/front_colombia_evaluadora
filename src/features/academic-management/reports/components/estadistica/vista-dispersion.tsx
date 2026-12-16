"use no memo"

import { CartesianGrid, LabelList, ReferenceArea, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"

import { toPunto, type DispersionRow } from "@/features/academic-management/reports/api/query/estadistica-mappers"
import { useVistaEstadisticaQuery } from "@/features/academic-management/reports/api/query/use-estadistica-query"
import type { PuntoDispersion } from "@/features/academic-management/reports/api/types/estadistica"
import { ConDatos, Mensaje } from "@/features/academic-management/reports/components/estadistica/estadistica-comun"
import { maximoEscala } from "@/features/academic-management/reports/utils/estadistica-graficos"

const config: ChartConfig = {
  asistencia: { label: "Asistencia %" },
  promedio: { label: "Promedio" },
}

const MAX_ROTULOS = 15

function Diagrama({ puntos }: { puntos: PuntoDispersion[] }) {
  if (puntos.some((p) => p.promedio == null)) return <Mensaje>La escala no es numérica; consulte la tabla.</Mensaje>
  const { limiteX, limiteY, formato } = puntos[0]
  const maximo = maximoEscala(formato, puntos.map((p) => p.promedio ?? 0))
  const minimoX = Math.floor(Math.min(70, ...puntos.map((p) => p.asistencia)) / 10) * 10
  const zona = (x1: number, x2: number, y1: number, y2: number, nombre: string, arriba: boolean, color: string) => (
    <ReferenceArea
      x1={x1}
      x2={x2}
      y1={y1}
      y2={y2}
      fill={color}
      fillOpacity={0.06}
      label={{ value: nombre, position: arriba ? "insideTop" : "insideBottom", className: "fill-muted-foreground font-bold" }}
    />
  )

  return (
    <ChartContainer config={config} className="aspect-auto h-96 w-full max-w-4xl">
      <ScatterChart margin={{ right: 24, bottom: 24 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          type="number"
          dataKey="asistencia"
          domain={[minimoX, 100]}
          tickFormatter={(v) => `${v} %`}
          label={{ value: "Asistencia (% de sesiones)", position: "bottom" }}
        />
        <YAxis type="number" dataKey="promedio" domain={[0, maximo]} width={32} />
        {limiteX != null && limiteY != null && (
          <>
            {zona(minimoX, limiteX, limiteY, maximo, "Alto rendimiento con baja asistencia", true, "var(--yellow)")}
            {zona(limiteX, 100, limiteY, maximo, "Estable", true, "var(--green)")}
            {zona(minimoX, limiteX, 0, limiteY, "Riesgo crítico", false, "var(--red)")}
            {zona(limiteX, 100, 0, limiteY, "Refuerzo académico", false, "var(--orange)")}
            <ReferenceLine x={limiteX} strokeDasharray="4 4" stroke="var(--muted-foreground)" />
            <ReferenceLine y={limiteY} strokeDasharray="4 4" stroke="var(--muted-foreground)" />
          </>
        )}
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, datos) => datos[0]?.payload?.etiqueta} />} />
        <Scatter data={puntos} fill="var(--primary)">
          {/* Con muchos puntos los rótulos se montan: el nombre queda en el tooltip. */}
          {puntos.length <= MAX_ROTULOS && <LabelList dataKey="etiqueta" position="right" className="fill-foreground" />}
        </Scatter>
      </ScatterChart>
    </ChartContainer>
  )
}

/** % de asistencia contra promedio, con los cuatro cuadrantes rotulados. */
export function VistaDispersion({ filtros }: { filtros: Record<string, unknown> }) {
  const consulta = useVistaEstadisticaQuery("dispersion", filtros, (r: DispersionRow) => toPunto(r))
  return <ConDatos consulta={consulta}>{(puntos) => <Diagrama puntos={puntos} />}</ConDatos>
}
