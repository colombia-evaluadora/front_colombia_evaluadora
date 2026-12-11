"use no memo"

import { useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import {
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTabs,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Button } from "@/components/ui/button"
import { EyeIcon, GavelIcon, PersonRemoveIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"

import { useSolicitudesQuery } from "@/features/evaluacion-desempeno/api/query/use-recursos-query"
import type { EstadoSolicitud, SolicitudesParams, SolicitudResumen, TipoSolicitud } from "@/features/evaluacion-desempeno/api/types"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"
import { EstadoSolicitudBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"
import {
  DialogDecidirSolicitud,
  DialogPresentarImpedimento,
  DialogVerSolicitud,
} from "@/features/evaluacion-desempeno/components/recursos/dialogos-solicitud"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"
import { desempenoRecursosSolicitudesRoute } from "@/router"

type Modal = { tipo: "ver" | "decidir"; s: SolicitudResumen } | { tipo: "impedimento" }

/**
 * Solicitudes sobre el evaluador (D.3.SOL.1; Regla 20): impedimentos (los presenta el evaluador) y recusaciones (el
 * evaluado). El superior jerárquico las decide; el evaluador presenta impedimentos y no ve la columna Evaluador (es
 * él); el Administrador territorial consulta.
 */
export function SolicitudesTab({ tabs, verEvaluador, esEvaluador }: { tabs: ReactNode; verEvaluador: boolean; esEvaluador: boolean }) {
  const { notify } = useNotify()
  const search = desempenoRecursosSolicitudesRoute.useSearch()
  const navegar = desempenoRecursosSolicitudesRoute.useNavigate()
  const tipos = useLista("ED_TIPO_SOLICITUD")
  const estados = useLista("ED_ESTADO_SOLICITUD")
  const [modal, setModal] = useState<Modal | null>(null)
  const params: SolicitudesParams = {
    buscar: search.buscar ?? "",
    tipo: search.tipo ?? "",
    estado: search.estadoSolicitud ?? "",
    page: search.page,
    pageSize: search.pageSize,
  }
  const q = useSolicitudesQuery(params)
  const paginar = (p: { page?: number; pageSize?: number }) => navegar({ search: (prev) => ({ ...prev, ...p }), replace: true })

  const columnas: ColumnDef<SolicitudResumen>[] = [
    {
      id: "evaluado",
      accessorKey: "evaluado",
      header: "Evaluado",
      meta: { label: "Evaluado" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.evaluado}</span>,
    },
    ...(verEvaluador
      ? [
          {
            id: "evaluador",
            accessorFn: (s: SolicitudResumen) => s.evaluador ?? "",
            header: "Evaluador",
            meta: { label: "Evaluador" },
            enableSorting: false,
            cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.evaluador ?? "—"}</span>,
          } satisfies ColumnDef<SolicitudResumen>,
        ]
      : []),
    {
      id: "tipo",
      accessorKey: "tipo",
      header: "Tipo de solicitud",
      meta: { label: "Tipo de solicitud" },
      enableSorting: false,
      cell: ({ row }) => tipos.etiqueta(row.original.tipo),
    },
    {
      id: "presentada",
      accessorKey: "presentada",
      header: "Presentada",
      meta: { label: "Presentada" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.presentada)}</span>,
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado",
      meta: { label: "Estado" },
      enableSorting: false,
      cell: ({ row }) => <EstadoSolicitudBadge estado={row.original.estado} />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(2),
      cell: ({ row }) => {
        const s = row.original
        return (
          <AccionesFila
            etiqueta={`Acciones de la solicitud de ${s.evaluado}`}
            acciones={[
              { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => setModal({ tipo: "ver", s }) },
              {
                id: "decidir",
                label: "Decidir",
                icon: <GavelIcon />,
                disabled: !s.puedeDecidir,
                motivo: s.motivoNoDecide,
                onSelect: () => setModal({ tipo: "decidir", s }),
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
    getRowId: (s) => String(s.id),
    pageIndex: params.page,
    pageSize: params.pageSize,
    goToPage: (page) => paginar({ page }),
    setPageSize: (pageSize) => paginar({ pageSize, page: 0 }),
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: verEvaluador ? "desempeno-solicitudes-column-visibility" : "desempeno-solicitudes-evaluador-column-visibility",
  })
  const hayFiltros = Boolean(params.buscar || params.tipo || params.estado)
  const hecho = (texto: string) => {
    setModal(null)
    notify(texto, { variant: "success" })
  }

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle>Recursos y solicitudes</TableScreenTitle>
        <TableScreenTabs>{tabs}</TableScreenTabs>
        <TableScreenToolbar>
          <BuscadorFiltros
            id="desempeno-solicitudes-buscar"
            label="Buscar por evaluado o evaluador"
            buscar={params.buscar}
            filtros={[
              { clave: "tipo", label: "Tipo de solicitud", opciones: tipos.opciones },
              { clave: "estado", label: "Estado", opciones: estados.opciones },
            ]}
            valores={{ tipo: params.tipo, estado: params.estado }}
            onCambiar={({ buscar, valores }) =>
              navegar({
                search: (prev) => ({
                  ...prev,
                  buscar: buscar || undefined,
                  tipo: (valores.tipo || undefined) as TipoSolicitud | undefined,
                  estadoSolicitud: (valores.estado || undefined) as EstadoSolicitud | undefined,
                  page: 0,
                }),
                replace: true,
              })
            }
          />
          {/* Solo quien es evaluador de alguna evaluación presenta impedimentos (D.3.SOL.1). */}
          {esEvaluador ? (
            <TableScreenActions>
              <Button size="sm" onClick={() => setModal({ tipo: "impedimento" })}>
                <PersonRemoveIcon data-icon="inline-start" />
                Presentar impedimento
              </Button>
            </TableScreenActions>
          ) : null}
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={q.isPending}
          isError={q.isError}
          onRetry={() => void q.refetch()}
          errorMessage={q.error ? getErrorMessage(q.error) : undefined}
          emptyMessage={hayFiltros ? "No hay solicitudes para los filtros aplicados." : "No hay solicitudes sobre el evaluador."}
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
      {modal?.tipo === "ver" && <DialogVerSolicitud id={modal.s.id} onClose={() => setModal(null)} />}
      {modal?.tipo === "decidir" && <DialogDecidirSolicitud id={modal.s.id} onClose={() => setModal(null)} onHecho={hecho} />}
      {modal?.tipo === "impedimento" && (
        <DialogPresentarImpedimento
          onClose={() => setModal(null)}
          onHecho={(evaluado) => hecho(`Impedimento presentado: la evaluación de ${evaluado} queda con solicitud sobre el evaluador hasta que se decida.`)}
        />
      )}
    </>
  )
}
