"use no memo"

import { Fragment } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { TarjetaFila } from "@/components/tarjeta-fila"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Badge } from "@/components/ui/badge"
import { EyeIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"

import type { ColumnaTabla, Desglose, FilaTabla } from "@/features/inicio/api/types/inicio"
import { formatCelda } from "@/features/inicio/lib/formato"

const numerica = (c: ColumnaTabla) => c.tipo !== "TEXTO"

const valorCelda = (fila: FilaTabla, c: ColumnaTabla) => {
  const v = fila[c.id]
  return typeof v === "number" ? formatCelda(v, c.tipo === "PORCENTAJE") : (v ?? "—")
}

/** Columnas del desglose a partir de las que manda el back; las de números van centradas (CLAUDE.md §13). */
function columnasDe(columnas: ColumnaTabla[], lista: boolean, onVerEstudiantes?: (fila: FilaTabla) => void): ColumnDef<FilaTabla>[] {
  const conLista = onVerEstudiantes ? columnas.find((c) => c.enlace === "ESTUDIANTES") : undefined
  const datos: ColumnDef<FilaTabla>[] = columnas.map((c, j) => ({
    id: c.id,
    accessorFn: (fila) => fila[c.id],
    enableSorting: false,
    meta: { label: c.rotulo },
    header: () => {
      const titulo = c.ayuda ? <TituloConAyuda titulo={c.rotulo} ayuda={c.ayuda} /> : c.rotulo
      return numerica(c) ? <span className="flex justify-center text-center">{titulo}</span> : titulo
    },
    cell: ({ row }) => {
      const v = row.original[c.id]
      // Columna de estado (Condición, Solicitud de retiro): etiqueta con el tono que manda el back.
      if (c.tonos && typeof v === "string")
        return (
          <Badge variant="soft" color={c.tonos[v] ?? "muted"}>
            {/* En un span: Badge baja a minúsculas el texto suelto y rompería las siglas (SIMAT). */}
            <span>{v}</span>
          </Badge>
        )
      return (
        <span
          className={cn(
            "block",
            numerica(c) ? "text-center tabular-nums" : "whitespace-normal [overflow-wrap:anywhere]",
            // Como el prototipo: el grupo de cada fila (Sede y Jornada, Establecimiento, Profesional…) en negrita.
            j === 0 && !lista && "font-bold",
          )}
        >
          {valorCelda(row.original, c)}
        </span>
      )
    },
  }))
  if (!conLista) return datos
  // La celda no es un enlace (CLAUDE.md §13): la lista se abre con el ojo de la fila, deshabilitado si no hay nadie.
  return [
    ...datos,
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(1),
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de ${row.original.grupo}`}
          acciones={[
            {
              id: "ver-estudiantes",
              label: `Ver estudiantes: ${conLista.rotulo.toLowerCase()}`,
              icon: <EyeIcon />,
              onSelect: () => onVerEstudiantes!(row.original),
              disabled: !Number(row.original[conLista.id]),
            },
          ]}
        />
      ),
    },
  ]
}

interface TablaDesgloseProps {
  desglose: Desglose | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  errorMessage?: string
  pageIndex: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  /** Abre la lista de estudiantes de la fila (columna con `enlace: "ESTUDIANTES"`). */
  onVerEstudiantes?: (fila: FilaTabla) => void
  /** Lista de estudiantes (H.1.IND.3 y 4): la primera columna (Documento) sin negrita. */
  lista?: boolean
}

/**
 * Tabla del desglose (H.1.IND.*) con el `DataTable` común: «Columnas visibles», paginación y la fila Total al pie,
 * que suma lo mostrado (Guía, Sección 24).
 */
export function TablaDesglose({
  desglose,
  isPending,
  isError,
  onRetry,
  errorMessage,
  pageIndex,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onVerEstudiantes,
  lista = false,
}: TablaDesgloseProps) {
  const columnas = desglose?.columnas ?? []
  const pageCount = Math.max(1, Math.ceil((desglose?.totalCount ?? 0) / pageSize))
  const { table } = useDataTable({
    columns: columnasDe(columnas, lista, onVerEstudiantes),
    data: desglose?.filas ?? [],
    pageCount,
    pageIndex,
    pageSize,
    goToPage: onPageChange,
    setPageSize: onPageSizeChange,
    // Sin orden propio: el back manda las filas en el orden de la agrupación.
    sorting: [],
    setSorting: () => {},
    getRowId: (fila) => String(fila.clave ?? fila.grupo),
    columnVisibilityStorageKey: `inicio-desglose-${columnas.map((c) => c.id).join("-")}`,
  })
  const total = desglose?.total
  const hayFilas = (desglose?.filas.length ?? 0) > 0
  // En celular la tabla va en tarjetas y el Total, en una tarjeta más al final (DataTable no dibuja tarjetas con pie).
  const movil = useIsMobile()
  const conTotal = Boolean(total) && hayFilas && !isPending && !isError
  const columnasVisibles = table.getVisibleLeafColumns().flatMap((col) => columnas.find((x) => x.id === col.id) ?? [])

  return (
    <>
      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={onRetry}
        errorMessage={errorMessage}
        emptyMessage="No hay datos para los filtros aplicados."
        footerRow={
          total && hayFilas && !movil
            ? ({ spacer, actionsCellClassName }) => (
                <>
                  {table.getVisibleLeafColumns().map((col) => {
                    // La columna de acciones lleva antes la celda de respiro, igual que el encabezado y las filas.
                    if (col.id === "actions")
                      return [
                        <Fragment key="respiro">{spacer}</Fragment>,
                        <td key={col.id} aria-hidden className={cn("border-t-2 border-border p-0", actionsCellClassName)} />,
                      ]
                    const c = columnas.find((x) => x.id === col.id)
                    if (!c) return <td key={col.id} className="border-t-2 border-border p-0" />
                    return (
                      <td key={col.id} className={cn("border-t-2 border-border px-4 py-3 font-semibold", numerica(c) && "text-center tabular-nums")}>
                        {valorCelda(total, c)}
                      </td>
                    )
                  })}
                </>
              )
            : undefined
        }
      />
      {movil && conTotal && (
        <TarjetaFila
          className="mt-3 border-2"
          titulo={valorCelda(total!, columnasVisibles[0]) === "—" ? "Total" : valorCelda(total!, columnasVisibles[0])}
          pares={columnasVisibles.slice(1).map((c) => ({
            id: c.id,
            etiqueta: c.rotulo,
            valor: valorCelda(total!, c),
            className: "font-semibold tabular-nums",
          }))}
        />
      )}
      <Pagination
        viewOptions={<DataTableViewOptions table={table} />}
        pageIndex={pageIndex}
        pageCount={pageCount}
        canPrev={pageIndex > 0}
        canNext={pageIndex < pageCount - 1}
        totalCount={desglose?.totalCount ?? 0}
        pageSize={pageSize}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </>
  )
}
