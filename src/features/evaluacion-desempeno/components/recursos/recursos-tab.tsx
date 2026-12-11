"use no memo"

import { useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle, TableScreenToolbar } from "@/components/layout/table-screen"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Badge } from "@/components/ui/badge"
import { EyeIcon, GavelIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"

import { useRecursosQuery } from "@/features/evaluacion-desempeno/api/query/use-recursos-query"
import type { DecisionRecurso, EstadoRecurso, RecursoResumen, RecursosParams } from "@/features/evaluacion-desempeno/api/types"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"
import { EstadoRecursoBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"
import { DialogDetalleRecurso } from "@/features/evaluacion-desempeno/components/recursos/dialog-detalle-recurso"
import { FlujoResolverRecurso } from "@/features/evaluacion-desempeno/components/recursos/dialogos-recurso"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"
import { accionResolver } from "@/features/evaluacion-desempeno/lib/recursos"
import { desempenoRecursosSolicitudesRoute } from "@/router"

const RESUELVE = { EVALUADOR: "Evaluador", SUPERIOR: "Superior jerárquico" } as const

/**
 * Recursos (D.3.REC.1, 3 y 3a): reposiciones y apelaciones de las evaluaciones del alcance de quien consulta, sin
 * calificaciones (Regla 3). El evaluador resuelve la reposición y el superior jerárquico la apelación; el Administrador
 * territorial consulta. «Plazo vencido» es una marca bajo el nombre, no un estado.
 */
export function RecursosTab({ tabs }: { tabs: ReactNode }) {
  const { notify } = useNotify()
  const search = desempenoRecursosSolicitudesRoute.useSearch()
  const navegar = desempenoRecursosSolicitudesRoute.useNavigate()
  const tipos = useLista("ED_TIPO_RECURSO")
  const estados = useLista("ED_ESTADO_RECURSO")
  const [aResolver, setAResolver] = useState<RecursoResumen | null>(null)
  const params: RecursosParams = { buscar: search.buscar ?? "", estado: search.estado ?? "", page: search.page, pageSize: search.pageSize }
  const q = useRecursosQuery(params)
  const paginar = (p: { page?: number; pageSize?: number }) => navegar({ search: (prev) => ({ ...prev, ...p }), replace: true })

  const columnas: ColumnDef<RecursoResumen>[] = [
    {
      id: "evaluado",
      accessorKey: "evaluado",
      header: "Evaluado",
      meta: { label: "Evaluado" },
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1">
          <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.evaluado}</span>
          {/* Marca, no estado: la ven el evaluador, el superior y el Administrador territorial (D.3.REC.1). */}
          {row.original.plazoVencido ? (
            <Badge variant="soft" color="destructive">
              Plazo vencido
            </Badge>
          ) : null}
        </div>
      ),
    },
    {
      id: "tipo",
      accessorKey: "tipo",
      header: "Tipo de recurso",
      meta: { label: "Tipo de recurso" },
      enableSorting: false,
      cell: ({ row }) => tipos.etiqueta(row.original.tipo),
    },
    {
      id: "presentado",
      accessorKey: "presentado",
      header: "Presentado",
      meta: { label: "Presentado" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.presentado)}</span>,
    },
    {
      id: "resuelve",
      accessorKey: "resuelve",
      header: "Resuelve",
      meta: { label: "Resuelve" },
      enableSorting: false,
      cell: ({ row }) => RESUELVE[row.original.resuelve],
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado",
      meta: { label: "Estado" },
      enableSorting: false,
      cell: ({ row }) => <EstadoRecursoBadge estado={row.original.estado} />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(2),
      cell: ({ row }) => {
        const r = row.original
        return (
          <AccionesFila
            etiqueta={`Acciones del recurso de ${r.evaluado}`}
            acciones={[
              {
                id: "ver",
                label: "Ver detalle",
                icon: <EyeIcon />,
                onSelect: () => navegar({ search: (prev) => ({ ...prev, recurso: r.id }) }),
              },
              {
                id: "resolver",
                label: accionResolver(r.tipo),
                icon: <GavelIcon />,
                disabled: !r.puedeResolver,
                motivo: r.motivoNoResuelve,
                onSelect: () => setAResolver(r),
              },
            ]}
          />
        )
      },
    },
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: q.data?.rows ?? [],
    pageCount: q.data?.pageCount ?? 1,
    getRowId: (r) => String(r.id),
    pageIndex: params.page,
    pageSize: params.pageSize,
    goToPage: (page) => paginar({ page }),
    setPageSize: (pageSize) => paginar({ pageSize, page: 0 }),
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "desempeno-recursos-column-visibility",
  })
  const hayFiltros = Boolean(params.buscar || params.estado)
  const cerrarDetalle = () => navegar({ search: (prev) => ({ ...prev, recurso: undefined }), replace: true })
  const avisarResuelto = (evaluado: string, decision: DecisionRecurso, aviso: string) =>
    notify(
      decision === "MODIFICA"
        ? `Recurso resuelto: la valoración ajustada de ${evaluado} quedó vigente. ${aviso}`
        : `Recurso resuelto: se confirmó la evaluación de ${evaluado}. ${aviso}`,
      { variant: "success" },
    )

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle>Recursos y solicitudes</TableScreenTitle>
        <TableScreenTabs>{tabs}</TableScreenTabs>
        <TableScreenToolbar>
          <BuscadorFiltros
            id="desempeno-recursos-buscar"
            label="Buscar por nombre"
            buscar={params.buscar}
            filtros={[{ clave: "estado", label: "Estado", opciones: estados.opciones }]}
            valores={{ estado: params.estado }}
            onCambiar={({ buscar, valores }) =>
              navegar({
                search: (prev) => ({ ...prev, buscar: buscar || undefined, estado: (valores.estado || undefined) as EstadoRecurso | undefined, page: 0 }),
                replace: true,
              })
            }
          />
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={q.isPending}
          isError={q.isError}
          onRetry={() => void q.refetch()}
          errorMessage={q.error ? getErrorMessage(q.error) : undefined}
          emptyMessage={hayFiltros ? "No hay recursos para los filtros aplicados." : "No hay recursos presentados."}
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
      {search.recurso ? (
        <DialogDetalleRecurso
          id={search.recurso}
          onClose={cerrarDetalle}
          onResuelto={(r, decision, recurso) => {
            cerrarDetalle()
            avisarResuelto(recurso.evaluado, decision, r.aviso)
          }}
        />
      ) : null}
      {aResolver && (
        <FlujoResolverRecurso
          id={aResolver.id}
          onClose={() => setAResolver(null)}
          onHecho={(r, decision) => {
            setAResolver(null)
            avisarResuelto(aResolver.evaluado, decision, r.aviso)
          }}
        />
      )}
    </>
  )
}
