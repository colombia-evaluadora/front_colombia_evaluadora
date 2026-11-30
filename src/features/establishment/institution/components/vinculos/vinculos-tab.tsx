"use no memo"

import { useState, type ReactNode } from "react"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { ExportDialog } from "@/components/export-dialog"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { Pagination } from "@/components/pagination"
import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { establishmentsRoute } from "@/router"

import { exportVinculos } from "@/features/establishment/institution/api/mutations/vinculos"
import { useVinculosQuery } from "@/features/establishment/institution/api/query/use-vinculos"
import { SelectorEstablecimiento } from "@/features/establishment/institution/components/selector-establecimiento"
import { createVinculosColumns } from "@/features/establishment/institution/components/vinculos/columns-vinculos"
import {
  DialogDecidirVinculo,
  type DecisionVinculo,
} from "@/features/establishment/institution/components/vinculos/dialog-decidir-vinculo"
import { DialogDetalleVinculo } from "@/features/establishment/institution/components/vinculos/dialog-detalle-vinculo"
import {
  DialogVinculo,
  type ModoVinculo,
} from "@/features/establishment/institution/components/vinculos/dialog-vinculo"
import { SearchVinculos } from "@/features/establishment/institution/components/vinculos/search-vinculos"
import type { AccesoGestion } from "@/features/establishment/institution/hooks/use-acceso-gestion"
import { useVinculosFilters } from "@/features/establishment/institution/hooks/use-vinculos-filters"

interface VinculosTabProps {
  /** Título y pestañas de la vista: los pone la página. */
  encabezado: ReactNode
  acceso: AccesoGestion
}

/**
 * Pestaña Vínculos de participación (E.1.VIN.1; informe, 2.4 y Regla 111): personas sin matrícula ni
 * asignación vigente (exalumnos y personas externas) acreditadas para participar en procesos de postulación y
 * elección del establecimiento. Sin Eliminar: un vínculo admitido en un proceso se conserva.
 */
export function VinculosTab({ encabezado, acceso }: VinculosTabProps) {
  const search = establishmentsRoute.useSearch()
  const navigate = establishmentsRoute.useNavigate()
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()
  const { filters, applyFilters, clearAllFilters, activeFilterCount } = useVinculosFilters()
  const [formulario, setFormulario] = useState<ModoVinculo | null>(null)
  const [decision, setDecision] = useState<DecisionVinculo | null>(null)

  // El Superadministrador consulta eligiendo el establecimiento; los demás ven los suyos.
  const establecimientoId = acceso.esSuperAdmin ? search.ee : undefined
  const falteElegir = acceso.esSuperAdmin && establecimientoId == null

  const filtros = {
    establecimientoId,
    search: filters.search || undefined,
    tipoId: filters.tipos[0] ? Number(filters.tipos[0]) : undefined,
    estado: filters.estados[0],
    sortBy: sorting[0]?.id,
    sortDesc: sorting[0]?.desc,
  }
  const { data, isPending, isError, error, refetch } = useVinculosQuery(
    { ...filtros, pageIndex, pageSize },
    !falteElegir,
  )

  const verDetalle = (id: number | undefined) =>
    navigate({ search: (prev) => ({ ...prev, vinculo: id }), replace: true })

  const columns = createVinculosColumns({
    onVer: (v) => verDetalle(v.id),
    onModificar: (v) => setFormulario({ modo: "modificar", id: v.id }),
    onVerificar: (v) => setDecision({ vinculo: v, decision: "verificar" }),
    onRechazar: (v) => setDecision({ vinculo: v, decision: "rechazar" }),
    puedeGuardar: acceso.puedeGuardar,
  })

  const { table } = useDataTable({
    columns,
    data: falteElegir ? [] : (data?.rows ?? []),
    pageCount: data?.pageCount ?? -1,
    getRowId: (row) => String(row.id),
    pageIndex,
    pageSize,
    goToPage,
    setPageSize,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "table-vinculos-participacion-column-visibility",
  })

  return (
    <TableScreen>
      <TableScreenHeader>
        {encabezado}
        <TableScreenToolbar>
          {acceso.esSuperAdmin ? <SelectorEstablecimiento id="vinculos-establecimiento" /> : null}
          <SearchVinculos
            filters={filters}
            applyFilters={applyFilters}
            clearAllFilters={clearAllFilters}
            activeFilterCount={activeFilterCount}
          />
          <TableScreenActions>
            <ExportDialog
              label="Exportar vínculos"
              texto="Exportar"
              description="Elige un formato para exportar los vínculos que coinciden con la búsqueda y los filtros activos."
              disabled={falteElegir}
              onExport={(format) => exportVinculos({ format, filters: filtros })}
            />
            {acceso.puedeGuardar ? (
              <Button
                variant="fill"
                color="primary"
                size="sm"
                onClick={() => setFormulario({ modo: "nuevo" })}
              >
                <ControlPointIcon data-icon="inline-start" />
                Nuevo vínculo
              </Button>
            ) : null}
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>

      <TableScreenBody>
        <DataTable
          table={table}
          isPending={!falteElegir && isPending}
          isError={!falteElegir && isError}
          onRetry={refetch}
          emptyMessage={
            falteElegir
              ? "Elija un establecimiento para consultar sus vínculos de participación."
              : activeFilterCount > 0
                ? "Ningún vínculo coincide con la búsqueda y los filtros aplicados."
                : acceso.puedeGuardar
                  ? "Aún no hay vínculos de participación. Use Nuevo vínculo para registrar el primero."
                  : "Aún no hay vínculos de participación."
          }
          errorMessage={error ? getErrorMessage(error) : undefined}
        />

        {data && !falteElegir ? (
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
        ) : null}
      </TableScreenBody>

      <DialogDetalleVinculo
        id={search.vinculo}
        onClose={() => verDetalle(undefined)}
        puedeGuardar={acceso.puedeGuardar}
        onModificar={(id) => {
          verDetalle(undefined)
          setFormulario({ modo: "modificar", id })
        }}
      />
      <DialogVinculo
        abierto={formulario}
        establecimientoId={establecimientoId}
        onClose={() => setFormulario(null)}
      />
      <DialogDecidirVinculo decision={decision} onClose={() => setDecision(null)} />
    </TableScreen>
  )
}
