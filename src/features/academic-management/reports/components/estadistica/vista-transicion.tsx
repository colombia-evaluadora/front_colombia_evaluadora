"use no memo"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

import { toTransicion, type TransicionRow } from "@/features/academic-management/reports/api/query/estadistica-mappers"
import { useVistaEstadisticaQuery } from "@/features/academic-management/reports/api/query/use-estadistica-query"
import { Cabecera, ConDatos, NUMERICA } from "@/features/academic-management/reports/components/estadistica/estadistica-comun"
import { EstadisticaExportar } from "@/features/academic-management/reports/components/estadistica/estadistica-exportar"
import {
  cabecerasTransicion,
  formatoEntero,
  formatoPorcentaje,
  formatoPromedioTransicion,
} from "@/features/academic-management/reports/utils/estadistica-tabla"

interface Props {
  grupos: number[]
  periodos: number[]
  etiqueta: string
  abreviarPeriodo: (nombre: string) => string
}

/** A.5.EST.11: de dónde sale la columna Transición, por grupo. */
export function VistaTransicion({ grupos, periodos, etiqueta, abreviarPeriodo }: Props) {
  const filtros = { FK_TGRUPOS: grupos, PERIODOS: periodos }
  const consulta = useVistaEstadisticaQuery("transicion", filtros, (r: TransicionRow) => toTransicion(r))
  const dosPeriodos = periodos.length === 2
  return (
    <section className="flex flex-col gap-3" aria-label="Transición entre períodos">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold">Transición entre períodos</h3>
        {(consulta.data?.length ?? 0) > 0 && (
          <EstadisticaExportar endpoint="transicion" filtros={filtros} etiqueta={etiqueta} />
        )}
      </div>
      <ConDatos consulta={consulta}>
        {(filas) => {
          const titulos = cabecerasTransicion(filas, abreviarPeriodo, dosPeriodos)
          return (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Grupo</TableHead>
                  <Cabecera titulo="Estudiantes" ayuda="Estudiantes con resultado académico (RA) en los dos períodos comparados." />
                  <Cabecera titulo={titulos.promedioInicial} />
                  <Cabecera titulo={titulos.promedioFinal} />
                  <Cabecera
                    titulo={titulos.noAprobatorios}
                    ayuda={
                      dosPeriodos
                        ? "Estudiantes con valoración no aprobatoria en el primer período."
                        : "Resultados no aprobatorios, sumados en cada par de períodos consecutivos."
                    }
                  />
                  <Cabecera
                    titulo="Pasan a aprobatoria"
                    ayuda="De los no aprobatorios, los que quedan en aprobatoria en el período siguiente."
                  />
                  <Cabecera titulo="Transición" ayuda="Pasan a aprobatoria ÷ no aprobatorios × 100." />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filas.map((fila) => (
                  <TableRow key={fila.grupoId}>
                    <TableCell className="font-bold">{fila.grupo}</TableCell>
                    <TableCell className={NUMERICA}>{formatoEntero(fila.n)}</TableCell>
                    <TableCell className={NUMERICA}>{formatoPromedioTransicion(fila, "inicial")}</TableCell>
                    <TableCell className={NUMERICA}>{formatoPromedioTransicion(fila, "final")}</TableCell>
                    <TableCell className={NUMERICA}>{formatoEntero(fila.noAprobatorios)}</TableCell>
                    <TableCell className={NUMERICA}>{formatoEntero(fila.pasan)}</TableCell>
                    <TableCell className={cn(NUMERICA, "font-bold")}>{formatoPorcentaje(fila.pctTransicion)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        }}
      </ConDatos>
    </section>
  )
}
