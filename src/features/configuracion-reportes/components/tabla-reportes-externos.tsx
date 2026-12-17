"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import type { PaginatedResult } from "@/lib/response-envelope"

import type { ReporteResumen } from "@/features/configuracion-reportes/api/types-reportes-externos"
import { EstadoReporteBadge } from "@/features/configuracion-reportes/components/estado-reporte-badge"
import { accionesDeReporte, type AccionesReporte } from "@/features/configuracion-reportes/lib/acciones-reporte"

const ACCIONES_POR_FILA = 4

/** Listado de versiones de reportes externos (R.3.REP.1): orden y página del servidor. */
export function TablaReportesExternos({
  datos,
  isPending,
  error,
  onRetry,
  hayFiltros,
  acciones,
}: {
  datos: PaginatedResult<ReporteResumen> | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
  hayFiltros: boolean
  acciones: AccionesReporte
}) {
  const paginacion = useTablePagination()

  const columnas: ColumnDef<ReporteResumen>[] = [
    {
      id: "nombre",
      accessorKey: "nombre",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Nombre" />,
      meta: { label: "Nombre" },
      cell: ({ row }) => <span className="font-semibold whitespace-normal [overflow-wrap:anywhere]">{row.original.nombre}</span>,
    },
    {
      id: "sistemaDestino",
      accessorKey: "sistemaDestino",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Sistema" />,
      meta: { label: "Sistema" },
    },
    {
      id: "unidad",
      accessorKey: "unidad",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Unidad" />,
      meta: { label: "Unidad" },
    },
    {
      id: "version",
      accessorKey: "version",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Versión" />,
      meta: { label: "Versión" },
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      meta: { label: "Estado" },
      cell: ({ row }) => <EstadoReporteBadge estado={row.original.estado} />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(ACCIONES_POR_FILA),
      cell: ({ row }) => (
        <AccionesFila etiqueta={`Acciones de ${row.original.nombre} ${row.original.version}`} acciones={accionesDeReporte(row.original, acciones)} />
      ),
    },
  ]

  const { table } = useDataTable({
    ...paginacion,
    columns: columnas,
    data: datos?.rows ?? [],
    pageCount: datos?.pageCount ?? 1,
    getRowId: (r) => String(r.id),
    columnVisibilityStorageKey: "configuracion-reportes-externos-column-visibility",
  })

  return (
    <>
      <DataTable
        table={table}
        isPending={isPending}
        isError={Boolean(error)}
        onRetry={onRetry}
        isRowMuted={(row) => row.original.estado === "INACTIVO"}
        errorMessage={error ? getErrorMessage(error) : undefined}
        emptyMessage={hayFiltros ? "No hay reportes externos para los filtros aplicados." : "No hay reportes externos configurados."}
      />
      <Pagination
        pageIndex={paginacion.pageIndex}
        pageCount={datos?.pageCount ?? 1}
        canPrev={paginacion.pageIndex > 0}
        canNext={paginacion.pageIndex < (datos?.pageCount ?? 1) - 1}
        onPageChange={paginacion.goToPage}
        totalCount={datos?.totalCount ?? 0}
        pageSize={paginacion.pageSize}
        onPageSizeChange={paginacion.setPageSize}
        unidad="reportes"
        viewOptions={<DataTableViewOptions table={table} />}
      />
    </>
  )
}
