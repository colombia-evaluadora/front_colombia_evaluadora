"use no memo"

import * as React from "react"

import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { CaretDownIcon, CaretRightIcon } from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

import type {
  FilaTablaEstadistica,
  RotulosEstadistica,
} from "@/features/academic-management/reports/api/types/estadistica"
import {
  aplanarArbol,
  armarArbol,
  columnasValoracion,
  formatoCantidadPct,
  formatoEntero,
  formatoPorcentaje,
  formatoPromedio,
  generosPresentes,
  type FilaVisible,
} from "@/features/academic-management/reports/utils/estadistica-tabla"

interface Props {
  filas: FilaTablaEstadistica[]
  /** Nombre de la agrupación (primera columna); con rótulo del referente si es Asignatura. */
  agrupacion: string
  esArea: boolean
  rotulos: RotulosEstadistica | null
  desglosada: boolean
}

const NUMERICA = "text-center tabular-nums"

function Cabecera({ titulo, ayuda }: { titulo: string; ayuda: string }) {
  return (
    <TableHead className={NUMERICA}>
      <span className="inline-flex justify-center">
        <TituloConAyuda titulo={titulo} ayuda={ayuda} />
      </span>
    </TableHead>
  )
}

function CeldaGrupo({ visible, desglosada, alternar }: { visible: FilaVisible; desglosada: boolean; alternar: (clave: string) => void }) {
  const { nodo, profundidad, tieneHijos, abierto } = visible
  const etiqueta = nodo.fila.etiquetas[nodo.fila.nivel - 1] ?? ""
  const Flecha = abierto ? CaretDownIcon : CaretRightIcon
  return (
    <TableCell
      className={cn(tieneHijos && "font-bold")}
      style={desglosada ? { paddingLeft: `${0.75 + profundidad * 1.5}rem` } : undefined}
    >
      <span className="flex items-center gap-1">
        {tieneHijos ? (
          <button
            type="button"
            aria-label={`${abierto ? "Cerrar" : "Abrir"} ${etiqueta}`}
            aria-expanded={abierto}
            onClick={() => alternar(nodo.clave)}
            className="inline-flex size-5 items-center justify-center rounded-full outline-none hover:bg-primary-22 focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <Flecha className="size-4" />
          </button>
        ) : desglosada ? (
          <span className="size-5" aria-hidden />
        ) : null}
        {etiqueta}
      </span>
    </TableCell>
  )
}

function CeldasDatos({
  fila,
  valoraciones,
  generos,
  esArea,
}: {
  fila: FilaTablaEstadistica
  valoraciones: string[]
  generos: string[]
  esArea: boolean
}) {
  return (
    <>
      <TableCell className={NUMERICA}>{formatoEntero(fila.n)}</TableCell>
      <TableCell className={cn(NUMERICA, "font-bold")}>{formatoPromedio(fila)}</TableCell>
      {valoraciones.map((v) => (
        <TableCell key={v} className={NUMERICA}>
          {formatoCantidadPct(fila.distribucion.find((t) => t.valoracion === v))}
        </TableCell>
      ))}
      {!esArea && <TableCell className={NUMERICA}>{formatoEntero(fila.conPerdidas)}</TableCell>}
      {!esArea && <TableCell className={NUMERICA}>{formatoEntero(fila.sinPerdidas)}</TableCell>}
      {esArea && <TableCell className={NUMERICA}>{formatoPorcentaje(fila.pctAprobacion)}</TableCell>}
      {esArea && <TableCell className={NUMERICA}>{formatoPorcentaje(fila.pctReprobacion)}</TableCell>}
      {generos.map((g) => {
        const dato = fila.porGenero.find((x) => x.genero === g)
        return (
          <TableCell key={g} className={NUMERICA}>
            {dato ? `${formatoEntero(dato.cantidad)} · ${dato.promedio == null ? "—" : formatoPromedio({ ...fila, promedio: dato.promedio })}` : "—"}
          </TableCell>
        )
      })}
    </>
  )
}

/** Tabla de la Estadística: plana o en árbol con flecha por fila padre; el total, si el backend lo manda, va al final. */
export function EstadisticaTabla({ filas, agrupacion, esArea, rotulos, desglosada }: Props) {
  const [cerrados, setCerrados] = React.useState<ReadonlySet<string>>(new Set())
  const { raices, total } = armarArbol(filas)
  const visibles = aplanarArbol(raices, cerrados)
  // El backend manda la escala de menor a mayor; se pinta Superior → Bajo.
  const valoraciones = columnasValoracion(filas).reverse()
  const generos = generosPresentes(filas)
  const area = rotulos?.area.toLowerCase() ?? "asignatura"

  const alternar = (clave: string) =>
    setCerrados((prev) => {
      const siguiente = new Set(prev)
      if (!siguiente.delete(clave)) siguiente.add(clave)
      return siguiente
    })

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{agrupacion}</TableHead>
          <Cabecera titulo="Estudiantes" ayuda="Estudiantes con resultado académico (RA) en los períodos elegidos." />
          <Cabecera titulo="Promedio" ayuda="Promedio de los resultados académicos (RA) de sus estudiantes, en la escala del período." />
          {valoraciones.map((v) => (
            <TableHead key={v} className={NUMERICA}>
              {v}
            </TableHead>
          ))}
          {!esArea && <Cabecera titulo="Con áreas perdidas" ayuda={`Estudiantes con al menos una ${area} perdida.`} />}
          {!esArea && <Cabecera titulo="Sin áreas perdidas" ayuda={`Estudiantes sin ninguna ${area} perdida.`} />}
          {esArea && <Cabecera titulo="% aprobación" ayuda={`Porcentaje de estudiantes que aprueban la ${area}.`} />}
          {esArea && <Cabecera titulo="% reprobación" ayuda={`Porcentaje de estudiantes que reprueban la ${area}.`} />}
          {generos.map((g) => (
            <Cabecera key={g} titulo={g} ayuda={`Estudiantes de género ${g.toLowerCase()}: cantidad y promedio.`} />
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {visibles.map((visible) => (
          <TableRow key={visible.nodo.clave}>
            <CeldaGrupo visible={visible} desglosada={desglosada} alternar={alternar} />
            <CeldasDatos fila={visible.nodo.fila} valoraciones={valoraciones} generos={generos} esArea={esArea} />
          </TableRow>
        ))}
        {total && (
          <TableRow>
            <TableCell className="font-bold">Total</TableCell>
            <CeldasDatos fila={total} valoraciones={valoraciones} generos={generos} esArea={esArea} />
          </TableRow>
        )}
      </TableBody>
    </Table>
  )
}
