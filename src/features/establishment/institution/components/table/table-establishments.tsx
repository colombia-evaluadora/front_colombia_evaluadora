"use no memo"

import type { ReactNode } from "react"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenToolbar,
} from "@/components/layout/table-screen"

import { useEstablishmentsFilters } from "@/features/establishment/institution/hooks/use-filters"
import { useEstablishmentsQuery } from "@/features/establishment/institution/api/query/use-establishments"
import { useMunicipalitiesQuery } from "@/features/establishment/institution/api/query/use-municipalities"
import { useCatalogQuery } from "@/features/establishment/employees/api/query/use-catalogs"
import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import { CATALOGS } from "@/lib/catalogs"
import { columns } from "@/features/establishment/institution/components/table/columns-establishments"
import { ExportEstablishmentsDialog } from "@/features/establishment/institution/components/dialogs/dialog-export"
import { SearchEstablishments } from "@/features/establishment/institution/components/search/search-establishments"

interface EstablishmentsDataTableProps {
  /** Título y pestañas de la vista (Establecimientos, Orientaciones…): los pone la página. */
  encabezado: ReactNode
  // Acción principal, en la barra de herramientas.
  action?: ReactNode
}

export function EstablishmentsDataTable({ encabezado, action }: EstablishmentsDataTableProps) {
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()

  const { filters, queryFilters, applyFilters, clearAllFilters, activeFilterCount } =
    useEstablishmentsFilters()

  const { data: municipalities = [] } = useMunicipalitiesQuery()
  const { data: sectors = [] } = useCatalogQuery<CatalogItem>(CATALOGS.SECTORES)

  const { data, isPending, isError, error, refetch } = useEstablishmentsQuery({
    filters: queryFilters,
    sorting,
    pageIndex,
    pageSize,
  })

  const { table } = useDataTable({
    columns,
    data: data?.rows ?? [],
    pageCount: data?.pageCount ?? -1,
    // `getRowId` devuelve string; el id real es number.
    getRowId: (row) => String(row.id),
    pageIndex,
    pageSize,
    goToPage,
    setPageSize,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "table-establishments-column-visibility",
  })

  return (
    <TableScreen>
      <TableScreenHeader>
        {encabezado}
        <TableScreenToolbar>
          <SearchEstablishments
            filters={filters}
            applyFilters={applyFilters}
            clearAllFilters={clearAllFilters}
            activeFilterCount={activeFilterCount}
            municipalities={municipalities}
            sectors={sectors}
          />

          {/* Sin acciones por lote: Exportar y el primario al final (CLAUDE.md §13). */}
          <TableScreenActions>
            <ExportEstablishmentsDialog filters={queryFilters} />
            {action}
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          // Sin filtros, la tabla está vacía de verdad; con filtros, nada coincide.
          emptyMessage={
            activeFilterCount > 0
              ? "No hay establecimientos que coincidan con la búsqueda y los filtros aplicados."
              : "Aún no hay establecimientos. Use Nuevo establecimiento para crear el primero."
          }
          errorMessage={error ? getErrorMessage(error) : undefined}
        />

        {data && (
          <Pagination
            viewOptions={<DataTableViewOptions table={table} />}
            pageIndex={pageIndex}
            pageCount={data.pageCount}
            canPrev={pageIndex > 0}
            canNext={pageIndex < data.pageCount - 1}
            onPageChange={goToPage}
            totalCount={data.totalCount}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
          />
        )}
      </TableScreenBody>
    </TableScreen>
  )
}
