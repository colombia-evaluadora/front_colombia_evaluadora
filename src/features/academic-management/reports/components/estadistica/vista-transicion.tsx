"use no memo"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { InfoIcon } from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

import { toTransicion, type TransicionRow } from "@/features/academic-management/reports/api/query/estadistica-mappers"
import { useVistaEstadisticaQuery } from "@/features/academic-management/reports/api/query/use-estadistica-query"
import { Cabecera, ConDatos, NUMERICA } from "@/features/academic-management/reports/components/estadistica/estadistica-comun"
import {
  formatoEntero,
  formatoPorcentaje,
  formatoPromedio,
} from "@/features/academic-management/reports/utils/estadistica-tabla"

const nota = (promedio: number | null) =>
  formatoPromedio({ promedio, esNumerico: true, promedioValoracion: null, promedioSimbolo: null })

/** Aviso de A.5.EST.11a: menos de dos períodos con definitivas. */
export function AvisoTransicion({ sinDefinitivas }: { sinDefinitivas: string[] }) {
  return (
    <Alert variant="info">
      <InfoIcon />
      <AlertTitle>Se necesitan al menos dos períodos con definitivas guardadas.</AlertTitle>
      {sinDefinitivas.length > 0 && (
        <AlertDescription>
          {sinDefinitivas.join(", ")} no tiene definitivas guardadas. Elija otros períodos.
        </AlertDescription>
      )}
    </Alert>
  )
}

export function VistaTransicion({ filtros }: { filtros: Record<string, unknown> }) {
  const consulta = useVistaEstadisticaQuery("transicion", filtros, (r: TransicionRow) => toTransicion(r))
  return (
    <ConDatos consulta={consulta}>
      {(filas) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Grupo</TableHead>
              <Cabecera titulo="Estudiantes" />
              <Cabecera titulo={`Promedio ${filas[0].periodoInicial}`} />
              <Cabecera titulo={`Promedio ${filas[0].periodoFinal}`} />
              <Cabecera
                titulo={`No aprob. en ${filas[0].periodoInicial}`}
                ayuda="Estudiantes con valoración no aprobatoria en el primer período."
              />
              <Cabecera titulo="Pasan a aprobatoria" ayuda="De ellos, los que quedan en aprobatoria en el último." />
              <Cabecera
                titulo="Transición"
                ayuda="Pasan a aprobatoria ÷ no aprobatorios en el primer período × 100."
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((f) => (
              <TableRow key={f.grupoId}>
                <TableCell className="font-bold">{f.grupo}</TableCell>
                <TableCell className={NUMERICA}>{formatoEntero(f.n)}</TableCell>
                <TableCell className={NUMERICA}>{nota(f.promedioInicial)}</TableCell>
                <TableCell className={NUMERICA}>{nota(f.promedioFinal)}</TableCell>
                <TableCell className={NUMERICA}>{formatoEntero(f.noAprobatorios)}</TableCell>
                <TableCell className={NUMERICA}>{formatoEntero(f.pasan)}</TableCell>
                <TableCell className={cn(NUMERICA, "font-bold")}>{formatoPorcentaje(f.pctTransicion)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ConDatos>
  )
}
