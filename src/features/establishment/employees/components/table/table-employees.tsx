"use no memo"

import { useState, type ReactNode } from "react"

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
import { CATALOGS } from "@/lib/catalogs"
import { DialogRestablecerSegundoFactor } from "@/components/dialog-restablecer-segundo-factor"
import { useNotify } from "@/components/notice/notice-context"
import { useRestablecerSegundoFactorFuncionario } from "@/features/establishment/employees/api/mutations/restablecer-segundo-factor"
import type { FuncionarioListItem } from "@/features/establishment/employees/api/types/funcionario"
import { getErrorMessage } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import { XIcon } from "@/components/ui/icons"
import { employeesRoute } from "@/router"

import { useCatalogQuery } from "@/features/establishment/employees/api/query/use-catalogs"
import { useEmployeeRolesQuery } from "@/features/establishment/employees/api/query/use-employee-roles"
import { useFuncionariosQuery } from "@/features/establishment/employees/api/query/use-funcionarios"
import { useDocumentosCreadosQuery } from "@/features/configuracion-reportes/api/query/use-documentos-creados-query"
import { DialogGenerarDocumento } from "@/features/configuracion-reportes/components/dialog-generar-documento"
import { useGenerarDocumento } from "@/features/configuracion-reportes/hooks/use-generar-documento"
import { ESTADO_FUNCIONARIO_LABELS, ESTADO_FUNCIONARIO_OPTIONS } from "@/features/establishment/employees/api/ui-mappings"
import type { CatalogItem } from "@/features/establishment/employees/api/types/catalog"
import { useEmployeesFilters } from "@/features/establishment/employees/hooks/use-filters"
import { useEstablecimientoFuncionarios } from "@/features/establishment/employees/hooks/use-establecimiento-funcionarios"
import { createColumns } from "@/features/establishment/employees/components/table/columns-employees"
import { ExportEmployeesDialog } from "@/features/establishment/employees/components/dialogs/dialog-export"
import { EstablishmentSelect } from "@/features/establishment/employees/components/establishment-select"
import { SearchEmployees } from "@/features/establishment/employees/components/search/search-employees"
import { useFuncionariosSedesQuery } from "@/features/establishment/employees/api/query/use-funcionarios-opciones"

interface EmployeesDataTableProps {
  title: ReactNode
  /** Acción principal; recibe el establecimiento elegido para llevarlo a la página del funcionario. */
  action?: (establishmentId: number | null) => ReactNode
}

export function EmployeesDataTable({ title, action }: EmployeesDataTableProps) {
  const search = employeesRoute.useSearch()
  const navigate = employeesRoute.useNavigate()
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()
  const { filters, queryFilters, applyFilters, clearAllFilters, activeFilterCount } = useEmployeesFilters()
  const establecimiento = useEstablecimientoFuncionarios(search.establecimiento)

  const { data: roles = [] } = useEmployeeRolesQuery()
  const { data: workSchedules = [] } = useCatalogQuery<CatalogItem>(CATALOGS.WORK_SCHEDULES)
  const { data: campuses = [] } = useFuncionariosSedesQuery()
  const campusesDelEE = campuses.filter(
    (campus) => campus.establishmentId == null || campus.establishmentId === establecimiento.id,
  )

  const { data, isPending, isError, error, refetch } = useFuncionariosQuery(
    establecimiento.id == null
      ? null
      : { establishmentId: establecimiento.id, filters: queryFilters, sorting, pageIndex, pageSize },
  )

  const { notify } = useNotify()
  const restablecer = useRestablecerSegundoFactorFuncionario()
  const [aRestablecer, setARestablecer] = useState<FuncionarioListItem | null>(null)
  const { data: documentosCreados } = useDocumentosCreadosQuery("FUNCIONARIO")
  const { generar, enModal, cerrarModal } = useGenerarDocumento()
  const columns = createColumns({
    establishmentId: establecimiento.id,
    onRestablecerSegundoFactor: setARestablecer,
    documentosCreados,
    onGenerarDocumento: (documento, f) =>
      generar({
        documento,
        registro: { fuente: "FUNCIONARIO", id: f.id },
        nombre: f.name,
        detalle: [f.name, f.dataRestricted ? "" : `${f.documentType} ${f.documentNumber}`.trim(), ESTADO_FUNCIONARIO_LABELS[f.status]]
          .filter(Boolean)
          .join(" · "),
        establecimiento: establecimiento.id,
      }),
  })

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
    columnVisibilityStorageKey: "table-employees-column-visibility",
  })

  function elegirEstablecimiento(id: number) {
    // Las sedes son de cada establecimiento: el filtro de sede no se arrastra.
    navigate({ search: (prev) => ({ ...prev, establecimiento: id, sede: undefined, page: 0 }), replace: true })
  }

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle>{title}</TableScreenTitle>
        <TableScreenToolbar>
          {/* El buscador no baja de 18rem: si no cabe junto al combo, pasa a la línea siguiente. */}
          <div className="flex min-w-0 flex-1 flex-wrap items-end gap-3">
            {establecimiento.varios ? (
              <EstablishmentSelect
                establishments={establecimiento.establecimientos}
                value={establecimiento.id}
                onChange={elegirEstablecimiento}
              />
            ) : null}
            <SearchEmployees
              filters={filters}
              applyFilters={applyFilters}
              clearAllFilters={clearAllFilters}
              activeFilterCount={activeFilterCount}
              roles={roles}
              workSchedules={workSchedules}
              campuses={campusesDelEE}
              statuses={ESTADO_FUNCIONARIO_OPTIONS}
            />
          </div>

          <TableScreenActions>
            {establecimiento.id != null ? (
              <ExportEmployeesDialog establishmentId={establecimiento.id} filters={queryFilters} />
            ) : null}
            {action?.(establecimiento.id)}
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        <DataTable
          table={table}
          isPending={isPending || establecimiento.cargando}
          isError={isError}
          onRetry={refetch}
          // E.3.LIS.1: la fila de un funcionario Inactivo en el EE (Regla 101) va atenuada.
          isRowMuted={(row) => row.original.status === "I"}
          emptyMessage={
            !establecimiento.cargando && establecimiento.id == null ? (
              "No tiene establecimientos asignados."
            ) : activeFilterCount > 0 ? (
              <div className="flex flex-col items-center gap-2">
                <span>No hay funcionarios que coincidan con la búsqueda y los filtros aplicados.</span>
                <Button variant="outline" color="neutral" size="sm" onClick={clearAllFilters}>
                  <XIcon data-icon="inline-start" />
                  Limpiar filtros
                </Button>
              </div>
            ) : (
              "Aún no hay funcionarios en este establecimiento. Use Nuevo funcionario para registrar el primero."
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

      <DialogRestablecerSegundoFactor
        nombre={aRestablecer?.name ?? null}
        descripcion={(nombre) => (
          <>
            {nombre} quedará con el segundo factor inactivo y se cerrarán sus sesiones abiertas. Si quiere usarlo, lo
            activará de nuevo en Mi cuenta.
          </>
        )}
        pending={restablecer.isPending}
        error={restablecer.error}
        onClose={() => {
          restablecer.reset()
          setARestablecer(null)
        }}
        onConfirmar={(motivo) =>
          aRestablecer &&
          establecimiento.id != null &&
          restablecer.mutate(
            { funcionarioId: aRestablecer.id, establecimientoId: establecimiento.id, motivo },
            {
              onSuccess: () => {
                notify(`Se restableció el segundo factor de ${aRestablecer.name}. Le avisamos por correo.`, {
                  variant: "success",
                })
                restablecer.reset()
                setARestablecer(null)
              },
            },
          )
        }
      />
      {enModal && <DialogGenerarDocumento {...enModal} onClose={cerrarModal} />}
    </TableScreen>
  )
}
