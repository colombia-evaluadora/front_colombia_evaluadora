"use no memo"

import { useEffect, useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { useNavigate } from "@tanstack/react-router"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { TableScreenActions, TableScreenBody, TableScreenToolbar } from "@/components/layout/table-screen"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { optionTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { useQuerySearch } from "@/components/search/use-query-search"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircleIcon, ControlPointIcon, CopyIcon, EyeIcon, PencilIcon, ProhibitIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"

import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { EncabezadoConfiguracion } from "@/features/gestion-estudiantil/configuracion/components/encabezado-configuracion"
import { useCambiarEstadoProtocolo } from "@/features/evaluacion-desempeno/api/mutations/configuracion"
import { useProtocolosQuery } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import type { EstadoProtocolo, ProtocoloResumen } from "@/features/evaluacion-desempeno/api/types"
import { DialogoConfirmar } from "@/features/evaluacion-desempeno/components/dialogo-confirmar"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"
import { desempenoConfiguracionRoute } from "@/router"

const ESTADOS = [
  { value: "ACTIVO", label: "Activo" },
  { value: "INACTIVO", label: "Inactivo" },
]

interface Props {
  tabs: ReactNode
  aviso: ReactNode
  puedeEditar: boolean
}

/**
 * Protocolo de evaluación (D.5.PRO.1; informe, Sección 8.1). Un protocolo usado en un ciclo no se edita ni se
 * elimina: se crea una versión nueva o se inactiva (Regla 6). Por eso cada fila ofrece Ver detalle, Modificar (solo
 * si no se ha usado), Nueva versión e Inactivar o Activar.
 */
export function ProtocolosTab({ tabs, aviso, puedeEditar }: Props) {
  const search = desempenoConfiguracionRoute.useSearch()
  const navigateSearch = desempenoConfiguracionRoute.useNavigate()
  const navigate = useNavigate()
  const { notify } = useNotify()
  const [aCambiar, setACambiar] = useState<ProtocoloResumen | null>(null)

  const params = { buscar: search.buscar ?? "", estado: (search.estado ?? "") as EstadoProtocolo | "", page: search.page, pageSize: search.pageSize }
  const q = useProtocolosQuery(params)
  const cambiarEstado = useCambiarEstadoProtocolo()

  const actualizar = (cambio: { buscar?: string; estado?: EstadoProtocolo }) =>
    navigateSearch({ search: (prev) => ({ ...prev, ...cambio, page: 0 }), replace: true })

  const columnas: ColumnDef<ProtocoloResumen>[] = [
    { id: "nombre", accessorKey: "nombre", header: "Nombre", meta: { label: "Nombre" }, enableSorting: false },
    {
      id: "version",
      accessorKey: "version",
      meta: { label: "Versión" },
      enableSorting: false,
      header: () => <span className="flex justify-center">Versión</span>,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.version}</span>,
    },
    {
      id: "actoAdopcion",
      accessorKey: "actoAdopcion",
      header: "Acto de adopción",
      meta: { label: "Acto de adopción" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.actoAdopcion}</span>,
    },
    {
      id: "vigenteDesde",
      accessorKey: "vigenteDesde",
      header: "Vigente desde",
      meta: { label: "Vigente desde" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.vigenteDesde)}</span>,
    },
    {
      id: "usadoEnCiclos",
      accessorKey: "usadoEnCiclos",
      meta: { label: "Usado en ciclos" },
      enableSorting: false,
      header: () => <span className="flex justify-center">Usado en ciclos</span>,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.usadoEnCiclos}</span>,
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado",
      meta: { label: "Estado" },
      enableSorting: false,
      cell: ({ row }) =>
        row.original.estado === "ACTIVO" ? (
          <Badge variant="soft" color="success">
            Activo
          </Badge>
        ) : (
          <Badge variant="soft" color="neutral">
            Inactivo
          </Badge>
        ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(4),
      cell: ({ row }) => {
        const p = row.original
        const activo = p.estado === "ACTIVO"
        return (
          <AccionesFila
            etiqueta={`Acciones del ${p.nombre} versión ${p.version}`}
            acciones={[
              {
                id: "ver",
                label: "Ver detalle",
                icon: <EyeIcon />,
                onSelect: () => navigate({ to: paths.app.desempenoProtocoloDetalle.getHref(p.id) }),
              },
              {
                id: "modificar",
                label: "Modificar",
                icon: <PencilIcon />,
                disabled: !puedeEditar || !p.puedeEditar,
                motivo: puedeEditar && !p.puedeEditar ? "Ya se usó en un ciclo: cree una versión nueva." : null,
                onSelect: () => navigate({ to: paths.app.desempenoProtocoloEditar.getHref(p.id) }),
              },
              {
                id: "version",
                label: "Nueva versión",
                icon: <CopyIcon />,
                disabled: !puedeEditar,
                onSelect: () => navigate({ to: paths.app.desempenoProtocoloAgregar.getHref(), search: { desde: p.id } }),
              },
              {
                id: "estado",
                label: activo ? "Inactivar" : "Activar",
                icon: activo ? <ProhibitIcon /> : <CheckCircleIcon />,
                destructiva: activo,
                disabled: !puedeEditar,
                onSelect: () => setACambiar(p),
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
    goToPage: (page) => navigateSearch({ search: (prev) => ({ ...prev, page }), replace: true }),
    setPageSize: (pageSize) => navigateSearch({ search: (prev) => ({ ...prev, pageSize, page: 0 }), replace: true }),
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "desempeno-protocolos-column-visibility",
  })

  const hayFiltros = Boolean(params.buscar || params.estado)

  return (
    <>
      <EncabezadoConfiguracion tabs={tabs}>
        {aviso}
        <TableScreenToolbar>
          <BuscadorProtocolos buscar={params.buscar} estado={params.estado} onCambiar={actualizar} />
          <TableScreenActions>
            <Button size="sm" disabled={!puedeEditar} onClick={() => navigate({ to: paths.app.desempenoProtocoloAgregar.getHref(), search: {} })}>
              <ControlPointIcon data-icon="inline-start" />
              Nuevo protocolo
            </Button>
          </TableScreenActions>
        </TableScreenToolbar>
      </EncabezadoConfiguracion>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={q.isPending}
          isError={q.isError}
          onRetry={() => void q.refetch()}
          errorMessage={q.error ? getErrorMessage(q.error) : undefined}
          isRowMuted={(row) => row.original.estado === "INACTIVO"}
          emptyMessage={hayFiltros ? "No hay protocolos para los filtros aplicados." : "No hay protocolos de evaluación."}
        />
        <Pagination
          pageIndex={params.page}
          pageCount={q.data?.pageCount ?? 1}
          canPrev={params.page > 0}
          canNext={params.page < (q.data?.pageCount ?? 1) - 1}
          onPageChange={(page) => navigateSearch({ search: (prev) => ({ ...prev, page }), replace: true })}
          totalCount={q.data?.totalCount ?? 0}
          pageSize={params.pageSize}
          onPageSizeChange={(pageSize) => navigateSearch({ search: (prev) => ({ ...prev, pageSize, page: 0 }), replace: true })}
          viewOptions={<DataTableViewOptions table={table} />}
        />
      </TableScreenBody>

      {aCambiar && (
        <DialogoConfirmar
          titulo={`${aCambiar.estado === "ACTIVO" ? "Inactivar" : "Activar"} el ${aCambiar.nombre} versión ${aCambiar.version}`}
          accion={aCambiar.estado === "ACTIVO" ? "Inactivar" : "Activar"}
          icono={aCambiar.estado === "ACTIVO" ? <ProhibitIcon data-icon="inline-start" /> : <CheckCircleIcon data-icon="inline-start" />}
          destructiva={aCambiar.estado === "ACTIVO"}
          pendiente={cambiarEstado.isPending}
          error={cambiarEstado.error}
          onClose={() => {
            cambiarEstado.reset()
            setACambiar(null)
          }}
          onConfirmar={() =>
            cambiarEstado.mutate(
              { id: aCambiar.id, activo: aCambiar.estado !== "ACTIVO" },
              {
                onSuccess: () => {
                  notify(aCambiar.estado === "ACTIVO" ? "Protocolo inactivado." : "Protocolo activado.", { variant: "success" })
                  setACambiar(null)
                },
              },
            )
          }
        >
          {aCambiar.estado === "ACTIVO" ? (
            <p>No se podrá elegir en un cronograma nuevo. Los ciclos que ya lo usan lo conservan.</p>
          ) : (
            <p>Se podrá elegir otra vez en los cronogramas.</p>
          )}
        </DialogoConfirmar>
      )}
    </>
  )
}

type Filtros = { estado: string; search: string }

/** Buscador del listado (CLAUDE.md §13): nombre o acto de adopción, y el filtro Estado escrito en el mismo campo. */
function BuscadorProtocolos({
  buscar,
  estado,
  onCambiar,
}: {
  buscar: string
  estado: string
  onCambiar: (c: { buscar?: string; estado?: EstadoProtocolo }) => void
}) {
  const [open, setOpen] = useState(false)
  const [borrador, setBorrador] = useState(estado)
  useEffect(() => {
    if (open) setBorrador(estado)
  }, [open, estado])

  const syntax: QuerySyntax<Filtros> = {
    empty: { estado: "", search: "" },
    freeText: { key: "texto", field: "search" },
    terms: [optionTerm("estado", "estado", ESTADOS)],
  }
  const { search: texto, setSearch: setTexto } = useQuerySearch({
    syntax,
    filters: { estado, search: buscar },
    applyFilters: (next) => onCambiar({ buscar: next.search || undefined, estado: (next.estado || undefined) as EstadoProtocolo | undefined }),
  })
  const cuenta = estado ? 1 : 0

  return (
    <SearchQueryBar
      id="desempeno-protocolos-buscar"
      label="Buscar por nombre o acto de adopción"
      placeholder="Buscar"
      value={texto}
      onValueChange={setTexto}
      onClearAll={() => {
        onCambiar({ buscar: undefined, estado: undefined })
        setOpen(false)
      }}
      onClearFilters={() => {
        setBorrador("")
        onCambiar({ estado: undefined })
      }}
      activeFilterCount={cuenta + (buscar ? 1 : 0)}
      badgeCount={cuenta}
      open={open}
      onOpenChange={setOpen}
      onApply={() => {
        onCambiar({ estado: (borrador || undefined) as EstadoProtocolo | undefined })
        setOpen(false)
      }}
      size="lg"
      className="max-w-xl sm:w-full"
    >
      <div className="px-4">
        <ComboOpciones id="desempeno-protocolos-estado" label="Estado" value={borrador} options={ESTADOS} onChange={setBorrador} />
      </div>
    </SearchQueryBar>
  )
}
