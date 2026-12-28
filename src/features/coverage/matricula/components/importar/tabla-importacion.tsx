"use no memo"

import { useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { useDataTable } from "@/hooks/use-data-table"

import { Buscador } from "@/features/coverage/matricula-complementaria/components/buscador"
import { normalizar, ordenarLocal } from "@/features/coverage/matricula/lib/importar-ui"
import {
  Paginas,
  usePaginado,
} from "@/features/coverage/inscripcion-reservas/components/table/paginado-territorial"

export interface FiltroTabla<T> {
  key: string
  label: string
  /** Opciones sin «Todos»: se agrega sola. */
  opciones: { value: string; label: string }[]
  valor: (fila: T) => string
}

interface TablaImportacionProps<T> {
  id: string
  placeholder: string
  filas: T[]
  columns: ColumnDef<T>[]
  getRowId: (r: T) => string
  /** Texto en el que busca lo escrito sin clave. */
  textoBuscable: (fila: T) => string
  filtros?: FiltroTabla<T>[]
  emptyMessage: string
  columnVisibilityStorageKey: string
  /** Acciones a la derecha del buscador. */
  acciones?: ReactNode
  isPending?: boolean
  isError?: boolean
  onRetry?: () => void
  errorMessage?: string
}

/** Buscador con sus filtros en la sintaxis `campo:(valor)`, tabla ordenable y paginada en el front. */
export function TablaImportacion<T>(props: TablaImportacionProps<T>) {
  return (
    <TablePaginationProvider>
      <Contenido {...props} />
    </TablePaginationProvider>
  )
}

function Contenido<T>({
  id,
  placeholder,
  filas,
  columns,
  getRowId,
  textoBuscable,
  filtros = [],
  emptyMessage,
  columnVisibilityStorageKey,
  acciones,
  isPending = false,
  isError = false,
  onRetry = () => undefined,
  errorMessage,
}: TablaImportacionProps<T>) {
  const [texto, setTexto] = useState("")
  const [valores, setValores] = useState<Record<string, string>>({})
  const { sorting, goToPage } = useTablePagination()

  const q = normalizar(texto.trim())
  const filtradas = filas.filter(
    (f) =>
      (!q || normalizar(textoBuscable(f)).includes(q)) &&
      filtros.every((filtro) => !valores[filtro.key] || filtro.valor(f) === valores[filtro.key]),
  )
  const ordenadas = ordenarLocal(filtradas, sorting, columns)
  const p = usePaginado(ordenadas)
  const { table } = useDataTable({
    ...p.pagination,
    columns,
    data: p.pagina,
    pageCount: p.pageCount,
    getRowId,
    columnVisibilityStorageKey,
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Buscador
          id={id}
          placeholder={placeholder}
          texto={texto}
          filtros={filtros.map((f) => ({
            key: f.key,
            label: f.label,
            items: [{ value: "", label: "Todos" }, ...f.opciones],
            value: valores[f.key] ?? "",
          }))}
          onBuscar={(v, t) => {
            setValores(v)
            setTexto(t)
            goToPage(0)
          }}
          onLimpiar={() => {
            setValores({})
            setTexto("")
            goToPage(0)
          }}
        />
        {acciones && <div className="ml-auto flex flex-wrap items-center justify-end gap-2 max-md:ml-0 max-md:justify-start">{acciones}</div>}
      </div>
      <div>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={onRetry}
          errorMessage={errorMessage}
          emptyMessage={filas.length > 0 && filtradas.length === 0 ? "No hay filas con esa búsqueda." : emptyMessage}
        />
        <Paginas p={p} viewOptions={<DataTableViewOptions table={table} />} />
      </div>
    </div>
  )
}
