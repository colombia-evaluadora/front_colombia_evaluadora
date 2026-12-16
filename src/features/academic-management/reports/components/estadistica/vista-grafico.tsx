"use no memo"

import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"

import { toFilaTabla, useVistaEstadisticaQuery } from "@/features/academic-management/reports/api/query/use-estadistica-query"
import type { FilaTablaEstadistica } from "@/features/academic-management/reports/api/types/estadistica"
import { ConDatos, Mensaje } from "@/features/academic-management/reports/components/estadistica/estadistica-comun"
import { maximoEscala } from "@/features/academic-management/reports/utils/estadistica-graficos"
import { columnasValoracion, formatoPromedio } from "@/features/academic-management/reports/utils/estadistica-tabla"

// Color por nombre: la escala puede llegar sin alguna valoración y el índice correría los colores.
const COLOR_POR_VALORACION: Record<string, string> = {
  superior: "var(--blue)",
  alto: "var(--chart-3)",
  basico: "var(--green)",
  bajo: "var(--red)",
}
const COLORES = ["var(--blue)", "var(--chart-3)", "var(--green)", "var(--red)", "var(--orange)"]
const colorDe = (nombre: string, indice: number) =>
  COLOR_POR_VALORACION[nombre.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()] ?? COLORES[indice % COLORES.length]
const ALTO_FILA = 40

function Graficos({ filas }: { filas: FilaTablaEstadistica[] }) {
  const grupos = filas.filter((f) => f.nivel > 0)
  const valoraciones = columnasValoracion(grupos).reverse()
  const datos = grupos.map((f) => ({
    nombre: f.etiquetas[0] ?? "",
    promedio: f.promedio,
    etiqueta: formatoPromedio(f),
    ...Object.fromEntries(
      valoraciones.map((v, i) => [`v${i}`, f.distribucion.find((t) => t.valoracion === v)?.cantidad ?? 0]),
    ),
  }))
  const config: ChartConfig = Object.fromEntries([
    ["promedio", { label: "Promedio", color: "var(--primary)" }],
    ...valoraciones.map((v, i) => [`v${i}`, { label: v, color: colorDe(v, i) }]),
  ])
  const alto = { height: datos.length * ALTO_FILA + 60 }
  const maximo = maximoEscala(null, grupos.map((f) => f.promedio ?? 0))
  const numerica = grupos.every((f) => f.esNumerico)

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section>
        <h3 className="mb-2 text-sm font-bold">Promedio</h3>
        {numerica ? (
          <ChartContainer config={config} className="aspect-auto w-full" style={alto}>
            <BarChart data={datos} layout="vertical" margin={{ right: 40 }}>
              <XAxis type="number" domain={[0, maximo]} hide />
              <YAxis type="category" dataKey="nombre" width={90} tickLine={false} axisLine={false} />
              <Bar dataKey="promedio" fill="var(--color-promedio)" radius={2} background={{ fill: "var(--muted)" }}>
                <LabelList dataKey="etiqueta" position="right" className="fill-foreground" />
              </Bar>
            </BarChart>
          </ChartContainer>
        ) : (
          <Mensaje>La escala no es numérica; consulte la tabla.</Mensaje>
        )}
      </section>
      <section>
        <h3 className="mb-2 text-sm font-bold">Distribución por valoración</h3>
        <ChartContainer config={config} className="aspect-auto w-full" style={alto}>
          <BarChart data={datos} layout="vertical" stackOffset="expand">
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="nombre" width={90} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend verticalAlign="top" content={<ChartLegendContent />} />
            {valoraciones.map((v, i) => (
              <Bar key={v} dataKey={`v${i}`} stackId="d" fill={`var(--color-v${i})`}>
                <LabelList dataKey={`v${i}`} position="center" className="fill-white" formatter={(n) => (n ? n : "")} />
              </Bar>
            ))}
          </BarChart>
        </ChartContainer>
      </section>
    </div>
  )
}

/** Promedio por fila de la agrupación y distribución apilada por valoración. */
export function VistaGrafico({ filtros }: { filtros: Record<string, unknown> }) {
  const consulta = useVistaEstadisticaQuery("tabla", filtros, toFilaTabla)
  return <ConDatos consulta={consulta}>{(filas) => <Graficos filas={filas} />}</ConDatos>
}
