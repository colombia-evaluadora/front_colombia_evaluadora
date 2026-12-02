"use no memo"

import { useEffect, useMemo, useState, type ReactNode } from "react"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { TableScreenActions, TableScreenBody, TableScreenHeader, TableScreenToolbar } from "@/components/layout/table-screen"
import { getErrorMessage } from "@/lib/api-client"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"

import { ordenServidor, type OrdenServidor } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import {
  toServicioSocialFilters,
  useServicioSocialQuery,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/api/query/use-servicio-social-query"
import type { ServicioSocialQueryFilters } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { buildColumnsServicioSocial, ORDEN_SERVICIO_SOCIAL } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/columns-servicio-social"
import { DialogoCertificado } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/dialogos/dialogo-certificado"
import { SearchServicioSocial } from "@/features/gestion-estudiantil/actividades-extracurriculares/components/search-servicio-social"
import { useNavegacionActividades } from "@/features/gestion-estudiantil/actividades-extracurriculares/hooks/use-navegacion-actividades"
import { useServicioSocialFiltros } from "@/features/gestion-estudiantil/actividades-extracurriculares/hooks/use-servicio-social-filtros"

/** Sede y Jornada van ocultas de entrada; «Columnas visibles» las ofrece. */
const COLUMNAS_OCULTAS = { sede: false, jornada: false }

/** Pestaña Servicio social (G.5.SOC.LIS): un estudiante por fila con sus horas y su estado. */
export function ListadoServicioSocial({
  onFiltersChange,
  encabezado,
  acciones,
}: {
  onFiltersChange: (f: ServicioSocialQueryFilters, orden: OrdenServidor | undefined) => void
  /** Título y pestañas de la página: el encabezado lleva también la barra del buscador (como Observador). */
  encabezado?: ReactNode
  /** Exportar y Nueva actividad: en la línea del buscador, a la derecha (CLAUDE.md §13). */
  acciones?: ReactNode
}) {
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()
  const f = useServicioSocialFiltros(goToPage)
  const { irServicioSocial } = useNavegacionActividades()
  // Matrícula del certificado que se está descargando (null = cerrado).
  const [certificado, setCertificado] = useState<number | null>(null)

  const filters = useMemo(() => toServicioSocialFilters(f.search, f.filtros), [f.search, f.filtros])
  const orden = useMemo(() => ordenServidor(sorting, ORDEN_SERVICIO_SOCIAL), [sorting])
  useEffect(() => onFiltersChange(filters, orden), [filters, orden, onFiltersChange])
  const query = useServicioSocialQuery({ filters: filters && { ...filters, ...ordenServidor(sorting, ORDEN_SERVICIO_SOCIAL) }, pageIndex, pageSize })
  const columns = useMemo(
    () =>
      buildColumnsServicioSocial({
        onVer: (fila) => irServicioSocial(fila.id),
        onCertificado: (fila) => setCertificado(fila.id),
      }),
    [irServicioSocial],
  )

  const { table } = useDataTable({
    columns,
    data: query.data?.rows ?? [],
    pageCount: query.data?.pageCount ?? 1,
    getRowId: (row) => String(row.id),
    pageIndex,
    pageSize,
    goToPage,
    setPageSize,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "servicio-social-column-visibility",
    initialColumnVisibility: COLUMNAS_OCULTAS,
  })

  const { data, isPending, isError, error, refetch } = query
  const total = data?.totalCount ?? 0

  return (
    <>
      <TableScreenHeader>
        {encabezado}
        <TableScreenToolbar>
          <SearchServicioSocial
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
          emptyMessage={
            f.hayFiltros
              ? "No hay estudiantes para los filtros aplicados."
              : "Aún no hay estudiantes con servicio social."
          }
          errorMessage={error ? getErrorMessage(error) : undefined}
        />
        <Pagination
          pageIndex={pageIndex}
          pageCount={data?.pageCount ?? 1}
          canPrev={pageIndex > 0}
          canNext={pageIndex < (data?.pageCount ?? 1) - 1}
          onPageChange={goToPage}
          totalCount={total}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
          viewOptions={<DataTableViewOptions table={table} />}
        />
      </TableScreenBody>
      {certificado != null && <DialogoCertificado matricula={certificado} onClose={() => setCertificado(null)} />}
    </>
  )
}
