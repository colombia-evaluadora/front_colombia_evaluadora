"use no memo"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

import { toActividad, type ActividadRow } from "@/features/academic-management/reports/api/query/estadistica-mappers"
import {
  useVistaEstadisticaQuery,
  type OrigenEstadistica,
} from "@/features/academic-management/reports/api/query/use-estadistica-query"
import type { FilaActividad } from "@/features/academic-management/reports/api/types/estadistica"
import { Cabecera, ConDatos, NUMERICA } from "@/features/academic-management/reports/components/estadistica/estadistica-comun"
import { rankingCompeticion } from "@/features/academic-management/reports/utils/estadistica-graficos"
import {
  formatoEntero,
  formatoPorcentaje,
  formatoPromedio,
} from "@/features/academic-management/reports/utils/estadistica-tabla"

const decimal = new Intl.NumberFormat("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 2 })

const CRITERIOS: Partial<Record<string, (f: FilaActividad) => number | null>> = {
  RANKING_REPROBACION: (f) => f.pctReprobacion,
  RANKING_PROMEDIO: (f) => f.promedio,
}

/** Por actividad evaluativa; con un ranking se ordena aquí porque `ranking` no agrupa por actividad. */
export function VistaActividades({
  filtros,
  forma,
  rotulo,
  variosGrupos,
  origen,
}: {
  filtros: Record<string, unknown>
  forma: string
  rotulo: string
  variosGrupos: boolean
  origen?: OrigenEstadistica
}) {
  const consulta = useVistaEstadisticaQuery("actividades", filtros, (r: ActividadRow) => toActividad(r), origen)
  const criterio = CRITERIOS[forma]
  return (
    <ConDatos consulta={consulta}>
      {(filas) => {
        const ordenadas = criterio ? rankingCompeticion(filas, criterio) : filas.map((fila) => ({ puesto: null, fila }))
        return (
          <Table>
            <TableHeader>
              <TableRow>
                {criterio && <Cabecera titulo="Pto." ayuda="Puesto de competición." />}
                <TableHead>{rotulo}</TableHead>
                <Cabecera titulo="Calificaciones" ayuda="Estudiantes con nota." />
                <Cabecera titulo="Promedio" />
                <Cabecera
                  titulo="Desviación"
                  ayuda="Qué tan dispersas están las notas: a menor desviación, actividad más homogénea. Requiere al menos dos notas."
                />
                <Cabecera titulo="% de aprobación" ayuda="Porcentaje de aprobación." />
                <Cabecera titulo="% de reprobación" ayuda="Porcentaje de reprobación." />
              </TableRow>
            </TableHeader>
            <TableBody>
              {ordenadas.map(({ puesto, fila }) => (
                <TableRow key={fila.id}>
                  {criterio && <TableCell className={cn(NUMERICA, "font-bold")}>{puesto ?? "—"}</TableCell>}
                  <TableCell className="font-bold">
                    {variosGrupos ? `${fila.titulo} - ${fila.grupo}` : fila.titulo}
                  </TableCell>
                  <TableCell className={NUMERICA}>{formatoEntero(fila.n)}</TableCell>
                  <TableCell className={cn(NUMERICA, "font-bold")}>{formatoPromedio(fila)}</TableCell>
                  <TableCell className={NUMERICA}>
                    {fila.desviacion == null ? "—" : decimal.format(fila.desviacion)}
                  </TableCell>
                  <TableCell className={NUMERICA}>{formatoPorcentaje(fila.pctAprobacion)}</TableCell>
                  <TableCell className={NUMERICA}>{formatoPorcentaje(fila.pctReprobacion)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )
      }}
    </ConDatos>
  )
}
