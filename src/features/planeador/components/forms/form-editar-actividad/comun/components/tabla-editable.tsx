import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { ControlPointIcon, XIcon } from "@/components/ui/icons"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { SoloEdicion } from "@/features/planeador/components/forms/form-editar-actividad/comun/components/solo-edicion"

export interface ColumnaEditable<T> {
  id: string
  titulo: string
  /** Pinta «*» antes del título. */
  requerida?: boolean
  /** Ancho o alineación de la columna (clases de `TableHead`/`TableCell`). */
  className?: string
  render: (fila: T, indice: number) => ReactNode
}

/**
 * Tabla editable de filas con una columna por campo: los niveles de una rúbrica, los niveles de una
 * escala cualitativa y los elementos de una lista de cotejo (BL5.1, 5.6, 5.7, 5.8). Cada celda trae
 * su propio control; la tabla solo pone el encabezado, el «×» de cada fila y el botón de agregar.
 */
export function TablaEditable<T extends { id: number }>({
  filas,
  columnas,
  etiquetaQuitar,
  onQuitar,
  textoAgregar,
  onAgregar,
  disabled,
  pie,
}: {
  filas: T[]
  columnas: ColumnaEditable<T>[]
  /** Nombre accesible del «×» de la fila. */
  etiquetaQuitar: (fila: T, indice: number) => string
  onQuitar: (indice: number) => void
  textoAgregar: string
  onAgregar: () => void
  disabled: boolean
  /** Fila de totales u otro cierre bajo la tabla. */
  pie?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <Table>
        <TableHeader>
          <TableRow>
            {columnas.map((c) => (
              <TableHead key={c.id} className={cn("text-xs font-medium", c.className)}>
                {c.requerida && <span className="text-red">* </span>}
                {c.titulo}
              </TableHead>
            ))}
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.map((fila, indice) => (
            <TableRow key={fila.id}>
              {columnas.map((c) => (
                <TableCell key={c.id} className={cn("align-top", c.className)}>
                  {c.render(fila, indice)}
                </TableCell>
              ))}
              <TableCell className="w-10 align-top">
                <SoloEdicion>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          variant="ghost"
                          color="neutral"
                          size="icon-sm"
                          type="button"
                          aria-label={etiquetaQuitar(fila, indice)}
                          disabled={disabled}
                          onClick={() => onQuitar(indice)}
                        />
                      }
                    >
                      <XIcon />
                    </TooltipTrigger>
                    <TooltipContent>{etiquetaQuitar(fila, indice)}</TooltipContent>
                  </Tooltip>
                </SoloEdicion>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {pie}
      <SoloEdicion>
        <div>
          <Button variant="outline" color="neutral" size="sm" type="button" disabled={disabled} onClick={onAgregar}>
            <ControlPointIcon data-icon="inline-start" />
            {textoAgregar}
          </Button>
        </div>
      </SoloEdicion>
    </div>
  )
}
