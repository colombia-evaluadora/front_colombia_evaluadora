"use no memo"

import { useMemo, type ReactNode } from "react"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"

import { useAcademicPeriodsQuery } from "@/features/establishment/academic-period/api/query/use-academic-periods"
import { getErrorMessage } from "@/lib/api-client"
import { useAcademicPeriodFilters } from "@/features/establishment/academic-period/hooks/use-academic-period-filters"
import {
  columns,
  defaultColumnVisibility,
} from "@/features/establishment/academic-period/components/table/columns-academic-periods"
import { ExportAcademicPeriodsDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-export-academic-periods"
import { ExportSelectedAcademicPeriodsDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-export-selected-academic-periods"
import { DeleteSelectedAcademicPeriodsDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-delete-selected-academic-periods"
import { ClearSelectionAcademicPeriodsDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-clear-selection-academic-periods"
import { Button } from "@/components/ui/button"
import { XIcon } from "@/components/ui/icons"
import { SearchAcademicPeriods } from "@/features/establishment/academic-period/components/search/search-academic-periods"

interface AcademicPeriodsDataTableProps {
  title: ReactNode
  // Acción principal de la página (ej. "Agregar"). Va en la barra de
  // herramientas, junto al buscador, no en el encabezado.
  action?: ReactNode
  // Aviso fijo sobre el listado (p. ej. solo consulta por rol, Sección 8).
  notice?: ReactNode
}

export function AcademicPeriodsDataTable({ title, action, notice }: AcademicPeriodsDataTableProps) {
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()

  const { filters, queryFilters, applyFilters, clearAllFilters, activeFilterCount } =
    useAcademicPeriodFilters()

  const { data, isPending, isError, error, refetch } = useAcademicPeriodsQuery({
    filters: queryFilters,
    sorting,
    pageIndex,
    pageSize,
  })

  const { table, selectedIds, hasSelection, resetSelection } = useDataTable({
    columns,
    data: data?.rows ?? [],
    pageCount: data?.pageCount ?? -1,
    getRowId: (row) => String(row.id),
    pageIndex,
    pageSize,
    goToPage,
    setPageSize,
    sorting,
    setSorting,
    // v2: cambiaron las columnas por defecto; la preferencia vieja no aplica.
    columnVisibilityStorageKey: "table-academic-periods-column-visibility-v2",
    initialColumnVisibility: defaultColumnVisibility,
  })

  // Año lectivo + sede en vez del `name`: dos periodos de la misma sede se
  // llaman igual (el nombre no distingue), así que solo el nombre no alcanza
  // para identificar cuál falló. Solo alcanza los de la página cargada — si
  // el back rechaza un id seleccionado en otra página, el aviso cae al
  // motivo sin nombre (ver `formatBulkDeleteError`), no rompe nada.
  const namesById = useMemo(
    () =>
      new Map(
        (data?.rows ?? []).map((row) => [row.id, `${row.schoolYearId} - ${row.sedeName}`]),
      ),
    [data],
  )

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle>{title}</TableScreenTitle>
        <TableScreenToolbar>
          <SearchAcademicPeriods
            activeFilterCount={activeFilterCount}
            filters={filters}
            applyFilters={applyFilters}
            clearAllFilters={clearAllFilters}
          />

          {/* Con filas seleccionadas solo quedan las acciones sobre ellas (como el lote de Matrícula): limpiar,
              exportar y Eliminar al final. Sin selección, Exportar y el primario al final (CLAUDE.md §13). */}
          <TableScreenActions>
            {hasSelection ? (
              <>
                <ClearSelectionAcademicPeriodsDialog resetSelection={resetSelection} />
                <ExportSelectedAcademicPeriodsDialog
                  selectedIds={selectedIds}
                  resetSelection={resetSelection}
                />
                <DeleteSelectedAcademicPeriodsDialog
                  selectedIds={selectedIds}
                  namesById={namesById}
                  resetSelection={resetSelection}
                />
              </>
            ) : (
              <>
                <ExportAcademicPeriodsDialog filters={queryFilters} />
                {action}
              </>
            )}
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        {notice}
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          emptyMessage={
            activeFilterCount > 0 ? (
              <div className="flex flex-col items-center gap-2">
                <span>No hay períodos académicos que coincidan con la búsqueda y los filtros aplicados.</span>
                <Button variant="outline" color="neutral" size="sm" onClick={clearAllFilters}>
                  <XIcon data-icon="inline-start" />
                  Limpiar filtros
                </Button>
              </div>
            ) : (
              "Aún no hay períodos académicos. Use Nuevo período académico para crear el primero."
            )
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
