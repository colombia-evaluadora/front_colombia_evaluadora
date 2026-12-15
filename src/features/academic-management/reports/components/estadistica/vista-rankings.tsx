"use no memo"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { CaretRightIcon } from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

import { toRanking, type RankingRow } from "@/features/academic-management/reports/api/query/estadistica-mappers"
import { useVistaEstadisticaQuery } from "@/features/academic-management/reports/api/query/use-estadistica-query"
import type { FilaRanking } from "@/features/academic-management/reports/api/types/estadistica"
import { Cabecera, ConDatos, NUMERICA } from "@/features/academic-management/reports/components/estadistica/estadistica-comun"
import { marcaEstado } from "@/features/academic-management/reports/utils/estadistica-graficos"
import {
  formatoEntero,
  formatoPorcentaje,
  formatoPromedio,
} from "@/features/academic-management/reports/utils/estadistica-tabla"

const AYUDA_PUESTO = "Puesto de competición: en un empate se comparte y el siguiente salta."

const entero = (v: number | null) => (v == null ? "—" : formatoEntero(v))

function Nombre({ fila }: { fila: FilaRanking }) {
  return (
    <>
      {fila.estudiante}
      {fila.marca && <span className="ml-2 text-muted-foreground">{marcaEstado(fila.marca)}</span>}
    </>
  )
}

/** Ranking de las filas de la agrupación, por promedio o por % de reprobación. */
export function VistaRanking({
  filtros,
  agrupacion,
  reprobacion,
}: {
  filtros: Record<string, unknown>
  agrupacion: string
  reprobacion: boolean
}) {
  const consulta = useVistaEstadisticaQuery("ranking", filtros, (r: RankingRow) => toRanking(r))
  return (
    <ConDatos consulta={consulta}>
      {(filas) => {
        const generos = [...new Set(filas.flatMap((f) => f.porGenero.map((g) => g.genero)))]
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <Cabecera titulo="Pto." ayuda={AYUDA_PUESTO} />
                <TableHead>{agrupacion}</TableHead>
                <Cabecera titulo="Estudiantes" />
                <Cabecera titulo="Promedio" ayuda="Promedio de los resultados académicos (RA)." />
                {reprobacion && <Cabecera titulo="% reprob." ayuda="Porcentaje de estudiantes con áreas perdidas." />}
                {generos.map((g) => (
                  <Cabecera key={g} titulo={g} ayuda={`Género ${g.toLowerCase()}: cantidad y promedio.`} />
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.map((f) => (
                <TableRow key={f.etiqueta}>
                  <TableCell className={cn(NUMERICA, "font-bold")}>{entero(f.puesto)}</TableCell>
                  <TableCell className="font-bold">{f.etiqueta}</TableCell>
                  <TableCell className={NUMERICA}>{formatoEntero(f.n)}</TableCell>
                  <TableCell className={cn(NUMERICA, "font-bold")}>{formatoPromedio(f)}</TableCell>
                  {reprobacion && <TableCell className={NUMERICA}>{formatoPorcentaje(f.pctReprobacion)}</TableCell>}
                  {generos.map((g) => {
                    const dato = f.porGenero.find((x) => x.genero === g)
                    return (
                      <TableCell key={g} className={NUMERICA}>
                        {dato ? `${formatoEntero(dato.cantidad)} · ${formatoPromedio({ ...f, promedio: dato.promedio })}` : "—"}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )
      }}
    </ConDatos>
  )
}

/** Ranking de estudiantes: el retirado sale con su etiqueta, sin puesto ni RA. */
export function VistaEstudiantes({ filtros, porGenero }: { filtros: Record<string, unknown>; porGenero: boolean }) {
  const consulta = useVistaEstadisticaQuery("ranking", filtros, (r: RankingRow) => toRanking(r))
  return (
    <ConDatos consulta={consulta}>
      {(filas) => (
        <Table>
          <TableHeader>
            <TableRow>
              <Cabecera titulo="Pto." ayuda={AYUDA_PUESTO} />
              <TableHead>Documento</TableHead>
              <TableHead>Estudiante</TableHead>
              <TableHead>{porGenero ? "Género" : "Grado/Grupo"}</TableHead>
              <Cabecera titulo="RA" ayuda="Rendimiento académico." />
              <Cabecera titulo="Gan." ayuda="Áreas ganadas." />
              <Cabecera titulo="Perd." ayuda="Áreas perdidas." />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((f) => (
              <TableRow key={f.matriculaId}>
                <TableCell className={cn(NUMERICA, "font-bold")}>{entero(f.puesto)}</TableCell>
                <TableCell>{f.documento}</TableCell>
                <TableCell>
                  <Nombre fila={f} />
                </TableCell>
                <TableCell>{porGenero ? f.genero : f.grupo}</TableCell>
                <TableCell className={cn(NUMERICA, "font-bold")}>{f.puesto == null ? "—" : formatoPromedio(f)}</TableCell>
                <TableCell className={NUMERICA}>{f.puesto == null ? "—" : entero(f.ganadas)}</TableCell>
                <TableCell className={NUMERICA}>{f.puesto == null ? "—" : entero(f.perdidas)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </ConDatos>
  )
}

/** Lista con casillas para abrir la evolución de uno o varios estudiantes. */
export function VistaSeleccion({
  filtros,
  marcados,
  onMarcados,
  onEvolucion,
}: {
  filtros: Record<string, unknown>
  marcados: number[]
  onMarcados: (ids: number[]) => void
  onEvolucion: (ids: number[]) => void
}) {
  const consulta = useVistaEstadisticaQuery("ranking", filtros, (r: RankingRow) => toRanking(r))
  return (
    <ConDatos consulta={consulta}>
      {(filas) => {
        const ids = filas.flatMap((f) => (f.matriculaId == null ? [] : [f.matriculaId]))
        const elegidos = new Set(marcados)
        const todos = ids.every((id) => elegidos.has(id))
        return (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    aria-label="Marcar todos los estudiantes"
                    checked={todos}
                    indeterminate={!todos && marcados.length > 0}
                    onCheckedChange={() => onMarcados(todos ? [] : ids)}
                  />
                </TableHead>
                <TableHead>Estudiante</TableHead>
                <TableHead>Grupo</TableHead>
                <Cabecera titulo="RA" ayuda="Rendimiento académico." />
                <Cabecera titulo="Pto." ayuda={AYUDA_PUESTO} />
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.map((f) => {
                const id = f.matriculaId!
                const marcado = elegidos.has(id)
                return (
                  <TableRow key={id} data-state={marcado ? "selected" : undefined}>
                    <TableCell>
                      <Checkbox
                        aria-label={`Marcar a ${f.estudiante}`}
                        checked={marcado}
                        onCheckedChange={() => onMarcados(marcado ? marcados.filter((m) => m !== id) : [...marcados, id])}
                      />
                    </TableCell>
                    <TableCell className="font-bold">
                      <Nombre fila={f} />
                    </TableCell>
                    <TableCell>{f.grupo}</TableCell>
                    <TableCell className={NUMERICA}>{f.puesto == null ? "—" : formatoPromedio(f)}</TableCell>
                    <TableCell className={NUMERICA}>{entero(f.puesto)}</TableCell>
                    <TableCell>
                      <Button type="button" variant="link" size="sm" onClick={() => onEvolucion([id])}>
                        Ver evolución
                        <CaretRightIcon data-icon="inline-end" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )
      }}
    </ConDatos>
  )
}
