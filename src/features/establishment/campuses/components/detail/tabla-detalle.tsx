import { useContext, type ReactNode } from "react"

import {
  CoincideTodoContext,
  coincideBusqueda,
  normalizarBusqueda,
  Resaltado,
  useBusquedaDetalle,
} from "@/components/busqueda-detalle"
import { TarjetaFila } from "@/components/tarjeta-fila"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useIsMobile } from "@/hooks/use-mobile"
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

function valorCelda(fila: FilaDetalle, i: number, busqueda: string) {
  const celda = fila.celdas[i]
  return fila.nodos?.[i] ?? (celda ? <Resaltado texto={celda} busqueda={busqueda} /> : "—")
}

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
  const movil = useIsMobile()
  const busqueda = useBusquedaDetalle()
  const todo = useContext(CoincideTodoContext)
  const buscando = normalizarBusqueda(busqueda) !== ""
  const visibles = buscando && !todo ? filas.filter((f) => coincideBusqueda(f.celdas.join(" "), busqueda)) : filas
  if (buscando && visibles.length === 0) return null
  // Celular: una tarjeta por fila (como `DataTable`), sin scroll lateral ni palabras partidas.
  if (movil && visibles.length > 0)
    return (
      <div role="list" aria-label={etiqueta} className="flex flex-col gap-3">
        {visibles.map((f) => (
          <TarjetaFila
            key={f.id}
            role="listitem"
            data-par-ficha=""
            className={f.inactiva ? "text-muted-foreground" : undefined}
            titulo={valorCelda(f, 0, busqueda)}
            pares={columnas.slice(1).map((c, j) => ({
              id: c.titulo,
              etiqueta: c.titulo,
              valor: valorCelda(f, j + 1, busqueda),
              className: c.numerica ? "tabular-nums" : undefined,
            }))}
          />
        ))}
      </div>
    )
  return (
    <Table aria-label={etiqueta}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {columnas.map((c) => (
            // Los títulos se parten si no caben (tableta), en vez de abrir scroll lateral.
            <TableHead key={c.titulo} className={cn("whitespace-normal", c.numerica && NUM)}>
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
              {f.celdas.map((_, i) => (
                <TableCell
                  key={columnas[i].titulo}
                  className={cn(
                    columnas[i].numerica ? NUM : "whitespace-normal [overflow-wrap:anywhere]",
                    f.inactiva && "text-muted-foreground",
                  )}
                >
                  {valorCelda(f, i, busqueda)}
                </TableCell>
              ))}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  )
}
