"use no memo"

import type { ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { ExportDialog } from "@/components/export-dialog"
import { TableScreenActions, TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle, TableScreenToolbar } from "@/components/layout/table-screen"
import { Pagination } from "@/components/pagination"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"
import { downloadReport } from "@/lib/report-client"

import { toAvanceBody, useAvanceConsolidadoQuery } from "@/features/evaluacion-desempeno/api/query/use-consolidado-query"
import type { AvanceConsolidado, ConsolidadoParams } from "@/features/evaluacion-desempeno/api/types"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"
import { opcionesCiclo } from "@/features/evaluacion-desempeno/lib/formato"
import { desempenoConsolidadoRoute } from "@/router"

/** Columnas de cantidades (D.4.CON.1), con los nombres completos de los estados. */
const CANTIDADES: { id: keyof AvanceConsolidado; label: string }[] = [
  { id: "enSeguimiento", label: "En seguimiento" },
  { id: "valoradas", label: "Valorada" },
  { id: "notificadas", label: "Notificada" },
  { id: "enRecurso", label: "En recurso" },
  { id: "enFirme", label: "En firme" },
  { id: "excluidas", label: "Excluida" },
]

/**
 * Avance (D.4.CON.1): una fila por ciclo de cada establecimiento del alcance, con las cantidades por estado. Nunca
 * nombres ni evaluaciones individuales (Regla 11). «Buscar por establecimiento» y el filtro Ciclo en el buscador.
 */
export function AvanceConsolidadoTab({ tabs }: { tabs: ReactNode }) {
  const search = desempenoConsolidadoRoute.useSearch()
  const navegar = desempenoConsolidadoRoute.useNavigate()
  const params: ConsolidadoParams = { buscar: search.buscar ?? "", ciclo: search.ciclo ?? null, page: search.page, pageSize: search.pageSize }
  const q = useAvanceConsolidadoQuery(params)
  const paginar = (p: { page?: number; pageSize?: number }) => navegar({ search: (prev) => ({ ...prev, ...p }), replace: true })

  const columnas: ColumnDef<AvanceConsolidado>[] = [
    {
      id: "establecimiento",
      accessorKey: "establecimiento",
      header: "Establecimiento",
      meta: { label: "Establecimiento" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.establecimiento}</span>,
    },
    {
      id: "ciclo",
      accessorKey: "ciclo",
      header: "Ciclo",
      meta: { label: "Ciclo" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{row.original.ciclo}</span>,
    },
    ...CANTIDADES.map(
      (c): ColumnDef<AvanceConsolidado> => ({
        id: c.id,
        accessorKey: c.id,
        header: () => <div className="text-center">{c.label}</div>,
        meta: { label: c.label },
        enableSorting: false,
        cell: ({ row }) => <div className="text-center tabular-nums">{row.original[c.id]}</div>,
      }),
    ),
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: q.data?.rows ?? [],
    pageCount: q.data?.pageCount ?? 1,
    getRowId: (r) => String(r.cicloId),
    pageIndex: params.page,
    pageSize: params.pageSize,
    goToPage: (page) => paginar({ page }),
    setPageSize: (pageSize) => paginar({ pageSize, page: 0 }),
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "desempeno-consolidado-avance-column-visibility",
  })
  const hayFiltros = Boolean(params.buscar || params.ciclo)

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle>Consolidado</TableScreenTitle>
        <TableScreenTabs>{tabs}</TableScreenTabs>
        <TableScreenToolbar>
          <BuscadorFiltros
            id="desempeno-consolidado-avance-buscar"
            label="Buscar por establecimiento"
            buscar={params.buscar}
            filtros={[{ clave: "ciclo", label: "Ciclo", opciones: opcionesCiclo() }]}
            valores={{ ciclo: params.ciclo ? String(params.ciclo) : "" }}
            onCambiar={({ buscar, valores }) =>
              navegar({
                search: (prev) => ({ ...prev, buscar: buscar || undefined, ciclo: valores.ciclo ? Number(valores.ciclo) : undefined, page: 0 }),
                replace: true,
              })
            }
          />
          <TableScreenActions>
            <ExportDialog
              label="Exportar avance"
              description="Exporta el avance con los filtros aplicados: cantidades por estado, sin nombres."
              texto="Exportar"
              onExport={(format) =>
                downloadReport("ed-consolidado", {
                  format,
                  filters: { ...toAvanceBody({ ...params, page: 0 }), VISTA: "AVANCE" },
                  // Columnas de reporting-service: las de la fila del back (snake_case), no los ids de la tabla.
                  columns: ["establecimiento", "ciclo", "en_seguimiento", "valoradas", "notificadas", "en_recurso", "en_firme", "excluidas"],
                })
              }
            />
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={q.isPending}
          isError={q.isError}
          onRetry={() => void q.refetch()}
          errorMessage={q.error ? getErrorMessage(q.error) : undefined}
          emptyMessage={hayFiltros ? "No hay ciclos para los filtros aplicados." : "No hay ciclos para mostrar."}
        />
        <Pagination
          pageIndex={params.page}
          pageCount={q.data?.pageCount ?? 1}
          canPrev={params.page > 0}
          canNext={params.page < (q.data?.pageCount ?? 1) - 1}
          onPageChange={(page) => paginar({ page })}
          totalCount={q.data?.totalCount ?? 0}
          pageSize={params.pageSize}
          onPageSizeChange={(pageSize) => paginar({ pageSize, page: 0 })}
          viewOptions={<DataTableViewOptions table={table} />}
        />
      </TableScreenBody>
    </>
  )
}
