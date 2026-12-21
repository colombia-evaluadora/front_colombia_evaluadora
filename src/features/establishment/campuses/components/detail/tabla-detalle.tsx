import { useContext, type ReactNode } from "react"

import {
  CoincideTodoContext,
  coincideBusqueda,
  normalizarBusqueda,
  Resaltado,
  useBusquedaDetalle,
} from "@/components/busqueda-detalle"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

export interface ColumnaDetalle {
  titulo: string
  numerica?: boolean
}

export interface FilaDetalle {
  id: string | number
  celdas: string[]
  /** Lo que se pinta en lugar del texto de una celda (p. ej. un Badge); el texto sigue sirviendo para buscar. */
  nodos?: (ReactNode | undefined)[]
  /** Fila inactiva: texto gris, sin opacidad (contraste). */
  inactiva?: boolean
}

const NUM = "text-center tabular-nums"

/**
 * Tabla de solo lectura de un Ver detalle con buscador: filtra las filas como `FichaDatos` filtra sus pares, y
 * cada fila visible cuenta como un dato (`data-par-ficha`) para el contador y `BloqueBuscable`.
 */
export function TablaDetalle({
  etiqueta,
  columnas,
  filas,
  vacio,
}: {
  etiqueta: string
  columnas: ColumnaDetalle[]
  filas: FilaDetalle[]
  vacio: string
}) {
  const busqueda = useBusquedaDetalle()
  const todo = useContext(CoincideTodoContext)
  const buscando = normalizarBusqueda(busqueda) !== ""
  const visibles = buscando && !todo ? filas.filter((f) => coincideBusqueda(f.celdas.join(" "), busqueda)) : filas
  if (buscando && visibles.length === 0) return null
  return (
    <Table aria-label={etiqueta}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {columnas.map((c) => (
            <TableHead key={c.titulo} className={c.numerica ? NUM : undefined}>
              {c.titulo}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {visibles.length === 0 ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={columnas.length} className="py-6 text-center whitespace-normal text-muted-foreground">
              {vacio}
            </TableCell>
          </TableRow>
        ) : (
          visibles.map((f) => (
            <TableRow key={f.id} data-par-ficha="" className={cn("hover:bg-transparent", f.inactiva && "text-muted-foreground")}>
              {f.celdas.map((celda, i) => (
                <TableCell
                  key={columnas[i].titulo}
                  className={cn(
                    columnas[i].numerica ? NUM : "whitespace-normal [overflow-wrap:anywhere]",
                    f.inactiva && "text-muted-foreground",
                  )}
                >
                  {f.nodos?.[i] ?? (celda ? <Resaltado texto={celda} busqueda={busqueda} /> : "—")}
                </TableCell>
              ))}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}
