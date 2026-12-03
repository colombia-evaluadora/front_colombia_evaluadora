import { Link } from "@tanstack/react-router"
import { Bar, BarChart, XAxis } from "recharts"

import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { paths } from "@/config/paths"

import { useEstablecimientoTiempo, useTarjetaTiempoQuery } from "@/features/gestion-estudiantil/convivencia/tiempo/api/use-tiempo"
import { diaCorto } from "@/features/gestion-estudiantil/convivencia/tiempo/utils/formato"

const CONFIG = { cantidad: { label: "Situaciones", color: "var(--blue)" } } satisfies ChartConfig

/**
 * Tarjeta «Convivencia en el tiempo» del Inicio de GE: cifra, barras por semana y enlace «Ver ›».
 * Lista para montar: el Inicio de GE no existe todavía en el front, así que nadie la importa.
 */
export function TarjetaConvivenciaTiempo({ semanas = 8 }: { semanas?: number }) {
  const est = useEstablecimientoTiempo()
  const { data = [], isError } = useTarjetaTiempoQuery(est, semanas)
  const cifra = data[0]?.cifra_total ?? 0
  const soloTipoI = data.some((b) => b.solo_tipo_i)
  if (isError) return null
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
      <h3 className="text-sm font-semibold">Convivencia en el tiempo</h3>
      <p className="text-3xl font-semibold tabular-nums">{cifra}</p>
      <p className="text-xs text-muted-foreground">
        {soloTipoI ? "Situaciones Tipo I" : "Situaciones"} en las últimas {semanas} semanas
      </p>
      <ChartContainer config={CONFIG} className="aspect-auto h-20 w-full">
        <BarChart data={data.map((b) => ({ ...b, etiqueta: diaCorto(b.semana) }))}>
          <XAxis dataKey="etiqueta" hide />
          <Bar dataKey="cantidad" fill="var(--color-cantidad)" radius={2} />
        </BarChart>
      </ChartContainer>
      <Link to={paths.app.convivencia.getHref()} search={{ tab: "tiempo" } as never} className="text-sm text-primary hover:underline">
        Ver ›
      </Link>
    </section>
  )
}
