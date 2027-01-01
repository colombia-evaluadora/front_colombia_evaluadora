"use no memo"

import { useOnlineOnly } from "@/lib/offline/use-online-only"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"

import { paths } from "@/config/paths"
import { useToggleReference } from "@/features/academic-management/curricular-references/hooks/use-toggle-reference"
import { useCurricularReferencesFilters } from "@/features/academic-management/curricular-references/hooks/use-filters"
import { useCurricularReferencesQuery } from "@/features/academic-management/curricular-references/api/query/use-curricular-references"
import { createColumns } from "@/features/academic-management/curricular-references/components/table/columns"
import { SearchCurricularReferences } from "@/features/academic-management/curricular-references/components/search/search-curricular-references"
import { ManageCurricularReferenceDialog } from "@/features/academic-management/curricular-references/components/dialogs/dialog-manage"
import { useEducationLevelsQuery } from "@/features/academic-management/curricular-references/api/query/use-education-levels"
import { useEvaluationTypesQuery, usePedagogicalApproachesQuery } from "@/features/academic-management/curricular-references/api/query/catalogos-lista-valor"
import type { CurricularReference } from "@/features/academic-management/curricular-references/api/types/curricular-reference"

export function CurricularReferencesDataTable() {
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()

  const { filters, queryFilters, applyFilters, clearAllFilters, activeFilterCount } =
    useCurricularReferencesFilters()

  const { data: educationLevels = [] } = useEducationLevelsQuery()
  const { data: pedagogicalApproaches = [] } = usePedagogicalApproachesQuery()
  const { data: evaluationTypes = [] } = useEvaluationTypesQuery()

  const { data, isPending, isPlaceholderData, isError, error, refetch } = useCurricularReferencesQuery({
    filters: queryFilters,
    sorting,
    pageIndex,
    pageSize,
  })

  // Una página que ya no existe (enlace guardado, lista reducida) llega vacía y sin total.
  const sinFilas = data?.rows.length === 0
  const paginaFueraDeRango = sinFilas && !isPlaceholderData && pageIndex > 0
  useEffect(() => {
    if (paginaFueraDeRango) goToPage(0)
  }, [paginaFueraDeRango, goToPage])

  const [editorOpen, setEditorOpen] = useState(false)
  const soloEnLinea = useOnlineOnly()
  // Sin escritura en el menú (roles de solo lectura) las acciones de escritura quedan deshabilitadas.
  const { puedeCrear, puedeEditar } = useMenuPermission("REFERENTES_CURRICULARES")
  const [editingReferenceId, setEditingReferenceId] = useState<number | null>(null)
  const navigate = useNavigate()
  const toggleReference = useToggleReference()

  function openCreateDialog() {
    setEditingReferenceId(null)
    setEditorOpen(true)
  }

  const openEditDialog = useCallback((reference: CurricularReference) => {
    setEditingReferenceId(reference.id)
    setEditorOpen(true)
  }, [])

  const openManageContent = useCallback(
    (reference: CurricularReference) => {
      void navigate({
        to: paths.app.gestionAcademicaReferentesCurricularesDetalle.getHref(reference.id),
        search: (prev) => prev,
      })
    },
    [navigate],
  )

  const { request: requestToggle, isBusy, blockedReason } = toggleReference
  const editarBloqueado = soloEnLinea.disabled

  const columns = useMemo(
    () =>
      createColumns({
        puedeEditar,
        editarBloqueado,
        onEdit: openEditDialog,
        onManage: openManageContent,
        onToggle: requestToggle,
        isBusy,
        blockedReason,
      }),
    [puedeEditar, editarBloqueado, openEditDialog, openManageContent, requestToggle, isBusy, blockedReason],
  )

  const { table } = useDataTable({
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
    columnVisibilityStorageKey: "table-curricular-references-column-visibility",
  })

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle>Referentes curriculares</TableScreenTitle>
        <TableScreenToolbar>
          <SearchCurricularReferences
            filters={filters}
            applyFilters={applyFilters}
            clearAllFilters={clearAllFilters}
            activeFilterCount={activeFilterCount}
            educationLevels={educationLevels}
            pedagogicalApproaches={pedagogicalApproaches}
          />

          <TableScreenActions>
            {puedeCrear ? (
            <Button
              variant="fill"
              color="primary"
              size="sm"
              onClick={openCreateDialog}
              disabled={soloEnLinea.disabled}
              title={soloEnLinea.tooltip ?? undefined}
              className="[&_svg:not([class*='size-'])]:size-4"
            >
              <ControlPointIcon data-icon="inline-start" />
              Nuevo referente
            </Button>
            ) : null}
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        <DataTable
          table={table}
          // Mientras se vuelve a una página válida no se anuncia un listado vacío.
          isPending={isPending || (sinFilas && (isPlaceholderData || pageIndex > 0))}
          // Sin red se muestran los datos restaurados de IndexedDB en vez del error.
          isError={isError && !data}
          onRetry={refetch}
          // Inactivo: visible y filtrable, pero atenuado (Regla 5).
          isRowMuted={(row) => !(row.original as CurricularReference).active}
          emptyMessage={
            activeFilterCount > 0
              ? "No hay referentes que coincidan con la búsqueda y los filtros aplicados."
              : puedeCrear
                ? "Aún no hay referentes curriculares. Use + Nuevo referente para crear el primero."
                : "Aún no hay referentes curriculares."
          }
          // Mensaje real del backend para distinguir permisos (403) de red.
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

      {toggleReference.dialogs}

      <ManageCurricularReferenceDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        curricularReferenceId={editingReferenceId}
        educationLevels={educationLevels}
        pedagogicalApproaches={pedagogicalApproaches}
        evaluationTypes={evaluationTypes}
      />
    </TableScreen>
  )
}
