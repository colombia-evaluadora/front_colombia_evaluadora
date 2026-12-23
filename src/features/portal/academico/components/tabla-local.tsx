"use no memo"

import { useState } from "react"
import type { ColumnDef, SortingState } from "@tanstack/react-table"

import { DataTable } from "@/components/data-table"
import { useDataTable } from "@/hooks/use-data-table"

interface TablaLocalProps<T> {
  columns: ColumnDef<T, any>[]
  data: T[]
  getRowId: (fila: T) => string
  isPending?: boolean
  error?: string
  onRetry?: () => void
  emptyMessage?: string
  /** Ordena en el cliente por las columnas con `accessorFn` y `enableSorting`. */
  ordenable?: boolean
}

function ordenar<T>(data: T[], columns: ColumnDef<T, any>[], sorting: SortingState) {
  const [orden] = sorting
  const columna = columns.find((c) => c.id === orden?.id)
  const accesor = columna && "accessorFn" in columna ? columna.accessorFn : undefined
  if (!orden || !accesor) return data
  const signo = orden.desc ? -1 : 1
  return [...data].sort((a, b) => {
    const x = accesor(a, 0) as string | number | null
    const y = accesor(b, 0) as string | number | null
    if (x == null) return 1
    if (y == null) return -1
    return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "es")) * signo
  })
}

/** Tabla común de las pantallas del portal: todo el contenido en una página, con orden en el cliente si se pide. */
export function TablaLocal<T>({
  columns,
  data,
  getRowId,
  isPending = false,
  error,
  onRetry,
  emptyMessage,
  ordenable = false,
}: TablaLocalProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([])
  const { table } = useDataTable({
    columns,
    data: ordenable ? ordenar(data, columns, sorting) : data,
    pageCount: 1,
    pageIndex: 0,
    pageSize: Math.max(data.length, 1),
    goToPage: () => {},
    setPageSize: () => {},
    sorting,
    setSorting,
    getRowId,
  })
  return (
    <DataTable
      table={table}
      isPending={isPending}
      isError={error != null}
      errorMessage={error}
      onRetry={onRetry ?? (() => {})}
      emptyMessage={emptyMessage}
    />
  )
}
