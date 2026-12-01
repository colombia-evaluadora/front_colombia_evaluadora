"use no memo"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import type { AccesoTiempo, SemanaTiempo } from "@/features/gestion-estudiantil/convivencia/tiempo/api/types"
import { semanaDel, diaCorto } from "@/features/gestion-estudiantil/convivencia/tiempo/utils/formato"

const CONFIG = {
  tipo_i: { label: "Tipo I", color: "var(--blue)" },
  tipo_ii: { label: "Tipo II", color: "var(--yellow)" },
  tipo_iii: { label: "Tipo III", color: "var(--red)" },
} satisfies ChartConfig

const CLAVES = ["tipo_i", "tipo_ii", "tipo_iii"] as const

interface PuntoTooltip {
  active?: boolean
  payload?: Array<{ payload: SemanaTiempo & { etiqueta: string } }>
}

function TooltipSemana({ active, payload }: PuntoTooltip) {
  const s = payload?.[0]?.payload
  if (!active || !s) return null
  return (
    <div className="grid gap-1 rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-md">
      <span className="font-medium">{semanaDel(s.semana)}</span>
      {CLAVES.map((k) => (
        <span key={k} className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">{CONFIG[k].label}</span>
          <span className="tabular-nums">{s[k] ?? s[`${k}_etiqueta` as "tipo_ii_etiqueta"] ?? "-"}</span>
        </span>
      ))}
      {s.total != null && (
        <span className="flex items-center justify-between gap-4 border-t border-border pt-1 font-medium">
          Total
          <span className="tabular-nums">{s.total}</span>
        </span>
      )}
    </div>
  )
}

/** Celda de la tabla: el número, o la etiqueta del servidor («menos de 5») cuando viene enmascarado. */
const celda = (valor: number | null, etiqueta?: string | null) => valor ?? etiqueta ?? "-"

/** Situaciones por semana: barras apiladas por tipo y la tabla con las mismas cifras (sin calcular nada aquí). */
export function BloqueSemanas({ filas, acceso }: { filas: SemanaTiempo[]; acceso: AccesoTiempo }) {
  const datos = filas.map((s) => ({ ...s, etiqueta: diaCorto(s.semana) }))
  const enmascaradas = acceso.enmascara
  const soloTipoI = acceso.modo === "GRUPO"
  const tipos = soloTipoI ? (["tipo_i"] as const) : CLAVES
  // El territorial ve las cifras enmascaradas: un total las dejaría deducir.
  const conTotal = !soloTipoI && !enmascaradas
  const ignorados = filas.some((s) => s.filtros_ignorados)

  return (
    <div className="flex flex-col gap-3">
      {ignorados && (
        <p className="text-xs text-muted-foreground">
          Esta vista agrega por establecimiento: los filtros de sede, jornada y grupo no se aplican.
        </p>
      )}
      <ChartContainer config={CONFIG} className="h-64 w-full aspect-auto">
        <BarChart data={datos} margin={{ left: 0, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="etiqueta" tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
          <ChartTooltip cursor={false} content={<TooltipSemana />} />
          <ChartLegend content={<ChartLegendContent />} />
          {tipos.map((k) => (
            <Bar key={k} dataKey={k} stackId="semana" fill={`var(--color-${k})`} radius={0} />
          ))}
        </BarChart>
      </ChartContainer>
      {enmascaradas && <p className="text-xs text-muted-foreground">Tipo II y III: menos de 5</p>}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Semana</TableHead>
            {tipos.map((k) => (
              <TableHead key={k} className="text-center">
                {CONFIG[k].label}
              </TableHead>
            ))}
            {conTotal && <TableHead className="text-center">Total</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.map((s) => (
            <TableRow key={s.semana}>
              <TableCell>{semanaDel(s.semana)}</TableCell>
              <TableCell className="text-center tabular-nums">{celda(s.tipo_i)}</TableCell>
              {!soloTipoI && (
                <>
                  <TableCell className="text-center tabular-nums">{celda(s.tipo_ii, s.tipo_ii_etiqueta)}</TableCell>
                  <TableCell className="text-center tabular-nums">{celda(s.tipo_iii, s.tipo_iii_etiqueta)}</TableCell>
                </>
              )}
              {conTotal && <TableCell className="text-center tabular-nums">{celda(s.total)}</TableCell>}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
