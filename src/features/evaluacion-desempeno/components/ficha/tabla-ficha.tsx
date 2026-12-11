"use no memo"

import type { ReactNode } from "react"
import type { ColumnDef, Row } from "@tanstack/react-table"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"

/**
 * Tabla de una pestaña de la ficha (compromisos, evidencias, acciones del plan anterior): pocas filas, todas en una
 * página, con el menú «Columnas visibles» bajo la tabla (CLAUDE.md §13).
 */
export function TablaFicha<T>({
  columnas,
  datos,
  getRowId,
  storageKey,
  isPending,
  error,
  onRetry,
  vacio,
  isRowMuted,
}: {
  columnas: ColumnDef<T>[]
  datos: T[] | undefined
  getRowId: (fila: T) => string
  storageKey: string
  isPending: boolean
  error?: unknown
  onRetry: () => void
  vacio: ReactNode
  isRowMuted?: (fila: Row<T>) => boolean
}) {
  const filas = datos ?? []
  const { table } = useDataTable({
    columns: columnas,
    data: filas,
    pageCount: 1,
    getRowId,
    pageIndex: 0,
    pageSize: Math.max(filas.length, 10),
    goToPage: () => {},
    setPageSize: () => {},
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: storageKey,
  })
  return (
    <div className="flex flex-col">
      <DataTable
        table={table}
        isPending={isPending}
        isError={Boolean(error)}
        onRetry={onRetry}
        errorMessage={error ? getErrorMessage(error) : undefined}
        emptyMessage={vacio}
        isRowMuted={isRowMuted}
      />
      <Pagination
        pageIndex={0}
        pageCount={1}
        canPrev={false}
        canNext={false}
        onPageChange={() => {}}
        totalCount={filas.length}
        pageSize={Math.max(filas.length, 10)}
        onPageSizeChange={() => {}}
        viewOptions={<DataTableViewOptions table={table} />}
      />
    </div>
  )
}
