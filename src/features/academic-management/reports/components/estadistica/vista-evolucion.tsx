"use no memo"

import { CartesianGrid, LabelList, Line, LineChart, XAxis, YAxis } from "recharts"

import { ChartContainer, type ChartConfig } from "@/components/ui/chart"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

import { toEvolucion, type EvolucionRow } from "@/features/academic-management/reports/api/query/estadistica-mappers"
import { useVistaEstadisticaQuery } from "@/features/academic-management/reports/api/query/use-estadistica-query"
import type { FilaEvolucion } from "@/features/academic-management/reports/api/types/estadistica"
import { Cabecera, ConDatos, NUMERICA } from "@/features/academic-management/reports/components/estadistica/estadistica-comun"
import { marcaEstado, maximoEscala } from "@/features/academic-management/reports/utils/estadistica-graficos"
import {
  formatoEntero,
  formatoPorcentaje,
  formatoPromedio,
} from "@/features/academic-management/reports/utils/estadistica-tabla"

const config: ChartConfig = { promedio: { label: "RA", color: "var(--primary)" } }

interface EstudianteProps {
  filas: FilaEvolucion[]
  abreviarPeriodo: (nombre: string) => string
}

function Estudiante({ filas, abreviarPeriodo }: EstudianteProps) {
  const [primera] = filas
  // `null` = quien consulta no ve el Observador de ese grupo.
  const conAnotaciones = filas.some((f) => f.anotacionesNegativas != null)
  const datos = filas.map((f) => ({ periodo: abreviarPeriodo(f.periodo),promedio: f.promedio, etiqueta: formatoPromedio(f) }))
  const maximo = maximoEscala(primera.formato, filas.map((f) => f.promedio ?? 0))

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-bold">
        {primera.estudiante} {marcaEstado(primera.marca)} · {primera.grupo}
      </h3>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Período</TableHead>
            <Cabecera titulo="RA" ayuda="Rendimiento académico." />
            <Cabecera titulo="Asistencia" />
            {conAnotaciones && <TableHead className={cn(NUMERICA, "whitespace-normal")}>Anotaciones negativas</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.map((f) => (
            <TableRow key={f.periodo}>
              <TableCell>{abreviarPeriodo(f.periodo)}</TableCell>
              <TableCell className={NUMERICA}>{formatoPromedio(f)}</TableCell>
              <TableCell className={NUMERICA}>{formatoPorcentaje(f.asistencia)}</TableCell>
              {conAnotaciones && (
                <TableCell className={NUMERICA}>
                  {f.anotacionesNegativas == null ? "—" : formatoEntero(f.anotacionesNegativas)}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {filas.every((f) => f.esNumerico) && (
        <ChartContainer config={config} className="aspect-auto h-40 w-full">
          <LineChart data={datos} margin={{ top: 20, right: 20 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="periodo" tickLine={false} interval={0} padding={{ left: 16, right: 16 }} />
            <YAxis domain={[0, maximo]} width={32} />
            <Line dataKey="promedio" stroke="var(--color-promedio)" strokeWidth={2} dot isAnimationActive={false}>
              <LabelList dataKey="etiqueta" position="top" className="fill-foreground font-bold" />
            </Line>
          </LineChart>
        </ChartContainer>
      )}
    </section>
  )
}

/** Evolución por período de los estudiantes marcados. */
export function VistaEvolucion({
  filtros,
  abreviarPeriodo,
}: {
  filtros: Record<string, unknown>
  abreviarPeriodo: (nombre: string) => string
}) {
  const consulta = useVistaEstadisticaQuery("evolucion", filtros, (r: EvolucionRow) => toEvolucion(r))
  return (
    <ConDatos consulta={consulta}>
      {(filas) => (
        <div className="grid gap-6 lg:grid-cols-2">
          {[...new Set(filas.map((f) => f.matriculaId))].map((id) => (
            <Estudiante key={id} filas={filas.filter((f) => f.matriculaId === id)} abreviarPeriodo={abreviarPeriodo} />
          ))}
        </div>
      )}
    </ConDatos>
  )
}
