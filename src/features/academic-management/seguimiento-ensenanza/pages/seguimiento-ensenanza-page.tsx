"use no memo"

import { useNavigate } from "@tanstack/react-router"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { ExportDialog } from "@/components/export-dialog"
import { AccionesSecundarias } from "@/components/layout/acciones-secundarias"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { paths } from "@/config/paths"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

import { useExportarSeguimiento } from "@/features/academic-management/seguimiento-ensenanza/api/mutations/export"
import { useSeguimientoOpcionesQuery } from "@/features/academic-management/seguimiento-ensenanza/api/query/use-seguimiento-opciones-query"
import { useSeguimientoQuery } from "@/features/academic-management/seguimiento-ensenanza/api/query/use-seguimiento-lista-query"
import type { OpcionesSeguimiento } from "@/features/academic-management/seguimiento-ensenanza/api/types"
import { BotonParametrosEficiencia } from "@/features/academic-management/seguimiento-ensenanza/components/dialogs/dialog-parametros-eficiencia"
import { SearchSeguimiento } from "@/features/academic-management/seguimiento-ensenanza/components/search/search-seguimiento"
import { buildColumnsSeguimiento } from "@/features/academic-management/seguimiento-ensenanza/components/table/columns-seguimiento"
import { useSeguimientoFilters } from "@/features/academic-management/seguimiento-ensenanza/hooks/use-seguimiento-filters"
import { rotuloComun } from "@/features/academic-management/seguimiento-ensenanza/lib/rotulos-seguimiento"

const SIN_OPCIONES: OpcionesSeguimiento = { sedes: [], jornadas: [], grupos: [], asignaturas: [], periodos: [] }

const VACIO = "No hay Responsables de enseñanza con carga académica en las Sedes y Jornadas elegidas."

function SeguimientoEnsenanzaContent() {
  const { pageIndex, pageSize, goToPage, setPageSize } = useTablePagination()
  const navigate = useNavigate()
  const filters = useSeguimientoFilters()
  const permiso = useMenuPermission("SEGUIMIENTO_ENSENANZA")
  const opciones = useSeguimientoOpcionesQuery()
  const exportar = useExportarSeguimiento()

  const { data, isPending, isError, error, refetch } = useSeguimientoQuery({
    filtros: filters.consulta,
    pageIndex,
    pageSize,
  })
  const pageCount = data?.pageCount ?? 1

  const rotulo = rotuloComun(
    (data?.rows ?? []).map((r) => ({ singular: r.rotuloEjecucion, plural: r.rotuloEjecucionPlural })),
  )
  const columns = buildColumnsSeguimiento({
    rotulo,
    onVerAgenda: (row) =>
      navigate({
        to: paths.app.seguimientoEnsenanzaAgenda.getHref(row.fkTfuncionario),
        search: { docente: row.docenteNombre, sede: row.fkTsede },
      } as never),
  })

  const { table } = useDataTable({
    columns,
    data: data?.rows ?? [],
    pageCount,
    getRowId: (row) => row.id,
    pageIndex,
    pageSize,
    goToPage,
    setPageSize,
    sorting: [],
    setSorting: () => undefined,
    columnVisibilityStorageKey: "seguimiento-ensenanza-column-visibility",
  })

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle>Seguimiento de la enseñanza</TableScreenTitle>
        <NoticeOutlet className="px-(--screen-spacing) pt-3" />
        <TableScreenToolbar>
          <SearchSeguimiento
            search={filters.search}
            onSearchChange={filters.setSearch}
            filters={filters.panel}
            applyFilters={filters.applyFilters}
            onClearAll={filters.clearAllFilters}
            onDraftChange={() => undefined}
            opciones={opciones.data ?? SIN_OPCIONES}
          />
          <TableScreenActions>
            <AccionesSecundarias>
              <BotonParametrosEficiencia puedeEditar={permiso.puedeEditar} rotulo={rotulo} />
              <ExportDialog
                label="Exportar seguimiento de la enseñanza"
                description="Exporta el tablero con los filtros aplicados."
                onExport={(format) =>
                  exportar.mutateAsync({ filtros: filters.consulta, format, opciones: opciones.data ?? SIN_OPCIONES })
                }
              />
            </AccionesSecundarias>
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          emptyMessage={VACIO}
          errorMessage={error ? getErrorMessage(error) : undefined}
        />
        <Pagination
          pageIndex={pageIndex}
          pageCount={pageCount}
          canPrev={pageIndex > 0}
          canNext={pageIndex < pageCount - 1}
          onPageChange={goToPage}
          totalCount={data?.totalCount ?? 0}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          unidad="Responsables de enseñanza"
          viewOptions={<DataTableViewOptions table={table} />}
        />
      </TableScreenBody>
    </>
  )
}

/** A.3.LIS.1: Seguimiento de la enseñanza, un tablero por Responsable de enseñanza con carga en el alcance del usuario. */
export function SeguimientoEnsenanzaPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <SeguimientoEnsenanzaContent />
      </TableScreen>
    </NoticeProvider>
  )
}
