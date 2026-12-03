"use no memo"

import { useEffect, type ReactNode } from "react"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { TableScreenActions, TableScreenBody, TableScreenHeader, TableScreenToolbar } from "@/components/layout/table-screen"
import { getErrorMessage } from "@/lib/api-client"

import type { OrdenServidor } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import type { ActividadesQueryFilters } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { DialogoInscribir } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/dialogos/dialogo-inscribir"
import { DialogoEstadoActividad } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/dialogos/dialogo-estado-actividad"
import { SearchActividades } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/search-actividades"
import { useActividadesLista } from "@/features/gestion-estudiantil/actividades-extracurriculares/hooks/use-actividades-lista"

/** Pestaña Actividades (G.5.ACT.LIS): búsqueda, filtros y tabla paginada en el servidor. */
export function ListadoActividades({
  onFiltersChange,
  encabezado,
  acciones,
}: {
  onFiltersChange: (f: ActividadesQueryFilters, orden: OrdenServidor | undefined) => void
  /** Título y pestañas de la página: el encabezado lleva también la barra del buscador (como Observador). */
  encabezado?: ReactNode
  /** Exportar y Nueva actividad: en la línea del buscador, a la derecha (CLAUDE.md §13). */
  acciones?: ReactNode
}) {
  const l = useActividadesLista()
  const { f, query, table, pageIndex, pageSize } = l
  const { data, isPending, isError, error, refetch } = query
  const total = data?.totalCount ?? 0
  const { filters, orden } = l
  useEffect(() => onFiltersChange(filters, orden), [filters, orden, onFiltersChange])

  return (
    <>
      <TableScreenHeader>
        {encabezado}
        <TableScreenToolbar>
          <SearchActividades
            search={f.search}
            onSearchChange={f.onSearchChange}
            filters={f.filtros}
            applyFilters={f.applyFilters}
            onClearAll={f.onClearAll}
            onDraftChange={f.onDraftChange}
            opciones={f.opciones}
          />
          {acciones && <TableScreenActions>{acciones}</TableScreenActions>}
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          isRowMuted={(row) => !row.original.esta_activa}
          emptyMessage={
            f.hayFiltros ? "No hay actividades para los filtros aplicados." : "Aún no hay actividades en este período."
          }
          errorMessage={error ? getErrorMessage(error) : undefined}
        />
        <Pagination
          pageIndex={pageIndex}
          pageCount={data?.pageCount ?? 1}
          canPrev={pageIndex > 0}
          canNext={pageIndex < (data?.pageCount ?? 1) - 1}
          onPageChange={l.goToPage}
          totalCount={total}
          pageSize={pageSize}
          onPageSizeChange={l.setPageSize}
          viewOptions={<DataTableViewOptions table={table} />}
        />
      </TableScreenBody>
      {l.inscribirEn && <DialogoInscribir actividad={l.inscribirEn} onClose={l.cerrarInscribir} />}
      {l.estadoDe && <DialogoEstadoActividad actividad={l.estadoDe} onClose={l.cerrarEstado} />}
    </>
  )
}
