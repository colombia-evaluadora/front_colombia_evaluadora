"use no memo"

import { useState } from "react"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { ExportDialog } from "@/components/export-dialog"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { Pagination } from "@/components/pagination"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { Button } from "@/components/ui/button"
import { FunnelXIcon } from "@/components/ui/icons"
import { AuditViewTabs } from "@/features/administration/audits/components/audit-view-tabs"
import { exportarIngresos } from "@/features/administration/ingresos/api/exportar-ingresos"
import { useIngresosQuery, useResumenIngresosQuery } from "@/features/administration/ingresos/api/query/use-ingresos-query"
import { FILTROS_ESTADO, type FiltroEstado, type IngresosFiltros } from "@/features/administration/ingresos/api/types/ingreso"
import { createIngresosColumns } from "@/features/administration/ingresos/components/columns-ingresos"
import { TarjetasIngresos } from "@/features/administration/ingresos/components/tarjetas-ingresos"
import { avisoSinRegistro, describirAlcance } from "@/features/administration/ingresos/lib/alcance"
import { Combo } from "@/features/bitacora/components/search-bitacora"
import { useEstablishmentsOptionsQuery } from "@/features/establishment/institution/api/query/use-establishments-options"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { useUser } from "@/lib/auth"

const SIN_FILTROS: IngresosFiltros = { q: "", estado: "", rol: "", establecimiento: "" }
const ESTADO_OPTIONS = Object.entries(FILTROS_ESTADO).map(([value, label]) => ({ value, label }))

/** Registro de actividad · Ingresos: quién ha entrado y quién no, para hacerle seguimiento. */
export function IngresosPage() {
  return (
    <TablePaginationProvider>
      <IngresosContent />
    </TablePaginationProvider>
  )
}

function IngresosContent() {
  const { data: user } = useUser()
  const esSuperAdmin = Boolean(user?.isSuperAdmin)
  const { data: establecimientos = [] } = useEstablishmentsOptionsQuery(esSuperAdmin)

  const [filters, setFilters] = useState(SIN_FILTROS)
  const [draft, setDraft] = useState(SIN_FILTROS)
  const [abierto, setAbierto] = useState(false)
  const paginacion = useTablePagination()

  const aplicar = (f: IngresosFiltros) => {
    setFilters(f)
    paginacion.goToPage(0)
  }
  const soloBusqueda = () => aplicar({ ...SIN_FILTROS, q: filters.q })
  const activos = [filters.estado, filters.rol, filters.establecimiento].filter(Boolean).length

  const { data: resumen } = useResumenIngresosQuery(filters)
  const { data, isPending, isError, error, refetch } = useIngresosQuery({
    filters,
    sorting: paginacion.sorting,
    pageIndex: paginacion.pageIndex,
    pageSize: paginacion.pageSize,
  })
  const { table } = useDataTable({
    columns: createIngresosColumns({ conEstablecimiento: esSuperAdmin }),
    data: data?.rows ?? [],
    pageCount: data?.pageCount ?? 0,
    getRowId: (row) => String(row.id),
    ...paginacion,
    columnVisibilityStorageKey: "ingresos-column-visibility",
  })

  const roles = resumen?.roles ?? []
  const alcance = describirAlcance(filters, roles, establecimientos.find((e) => String(e.id) === filters.establecimiento)?.name)

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle description={alcance}>Registro de actividad</TableScreenTitle>
        <AuditViewTabs />
        <TableScreenToolbar>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <SearchQueryBar
              id="ingresos-search"
              placeholder="Buscar por nombre, documento o correo"
              value={filters.q}
              onValueChange={(q) => aplicar({ ...filters, q })}
              onClearAll={() => {
                aplicar(SIN_FILTROS)
                setAbierto(false)
              }}
              onClearFilters={() => {
                soloBusqueda()
                setDraft(SIN_FILTROS)
              }}
              activeFilterCount={activos + (filters.q ? 1 : 0)}
              badgeCount={activos}
              open={abierto}
              onOpenChange={(o) => {
                if (o) setDraft(filters)
                setAbierto(o)
              }}
              onApply={() => {
                aplicar({ ...draft, q: filters.q })
                setAbierto(false)
              }}
              size="sm"
            >
              <div className="flex flex-col gap-3 px-4">
                <Combo
                  id="ingresos-estado"
                  label="Estado"
                  options={ESTADO_OPTIONS}
                  value={draft.estado}
                  onChange={(estado) => setDraft({ ...draft, estado: estado as FiltroEstado | "" })}
                />
                <Combo
                  id="ingresos-rol"
                  label="Rol"
                  options={roles.map((r) => ({ value: r.codigo, label: r.nombre }))}
                  value={draft.rol}
                  onChange={(rol) => setDraft({ ...draft, rol })}
                />
                {esSuperAdmin && (
                  <Combo
                    id="ingresos-establecimiento"
                    label="Establecimiento"
                    options={establecimientos.map((e) => ({ value: String(e.id), label: e.name }))}
                    value={draft.establecimiento}
                    onChange={(establecimiento) => setDraft({ ...draft, establecimiento })}
                  />
                )}
              </div>
            </SearchQueryBar>
          </div>
          <TableScreenActions>
            <ExportDialog
              label="Exportar ingresos"
              description="Exporta los usuarios que coinciden con la búsqueda y los filtros."
              disabled={!data?.rows.length}
              onExport={(formato) => exportarIngresos(formato, filters, alcance)}
            />
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        <TarjetasIngresos resumen={resumen} estado={filters.estado} onElegir={(estado) => aplicar({ ...filters, estado })} />
        {Boolean(resumen?.sinRegistro) && (
          <p className="mb-4 text-sm text-muted-foreground">{avisoSinRegistro(resumen!.sinRegistro)}</p>
        )}
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          errorMessage={error ? getErrorMessage(error) : undefined}
          emptyMessage={
            <span className="flex flex-col items-center gap-3">
              No hay usuarios que coincidan con la búsqueda y los filtros aplicados.
              {activos > 0 && (
                <Button size="sm" variant="outline" color="neutral" onClick={soloBusqueda}>
                  <FunnelXIcon data-icon="inline-start" />
                  Limpiar filtros
                </Button>
              )}
            </span>
          }
        />
        <Pagination
          viewOptions={<DataTableViewOptions table={table} />}
          pageIndex={paginacion.pageIndex}
          pageCount={data?.pageCount ?? 0}
          canPrev={paginacion.pageIndex > 0}
          canNext={paginacion.pageIndex < (data?.pageCount ?? 0) - 1}
          onPageChange={paginacion.goToPage}
          totalCount={data?.totalCount ?? 0}
          pageSize={paginacion.pageSize}
          onPageSizeChange={paginacion.setPageSize}
        />
      </TableScreenBody>
    </TableScreen>
  )
}
