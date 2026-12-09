"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { EyeIcon, LockIcon, LockOpenIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"

import type { CicloResumen } from "@/features/evaluacion-desempeno/api/types"
import { EstadoCicloBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"

export interface Paginado<T> {
  rows: T[]
  pageCount: number
  totalCount: number
}

const numero = (id: keyof CicloResumen & string, label: string): ColumnDef<CicloResumen> => ({
  id,
  accessorKey: id,
  meta: { label },
  enableSorting: false,
  header: () => <span className="flex justify-center">{label}</span>,
  cell: ({ row }) => <span className="block text-center tabular-nums">{row.original[id] as number}</span>,
})

/**
 * Tabla de ciclos con solo cantidades (D.1.CIC.1 y, con la columna Establecimiento, D.1.REC.2): nunca nombres ni
 * calificaciones (Regla 3). Acciones por fila: Ver detalle primero y, según la vista, Cerrar ciclo o Reabrir ciclo.
 */
export function TablaCiclos({
  territorial,
  datos,
  isPending,
  isError,
  error,
  onRetry,
  page,
  pageSize,
  onPage,
  onPageSize,
  hayFiltros,
  accionCerrar,
  accionReabrir,
  onVer,
  onCerrar,
  onReabrir,
}: {
  territorial: boolean
  datos: Paginado<CicloResumen> | undefined
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  page: number
  pageSize: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  hayFiltros: boolean
  /** Muestra «Cerrar ciclo» (vista del establecimiento). */
  accionCerrar: boolean
  /** Muestra «Reabrir ciclo» (Administrador territorial; el Supervisor territorial solo consulta). */
  accionReabrir: boolean
  onVer: (c: CicloResumen) => void
  onCerrar: (c: CicloResumen) => void
  onReabrir: (c: CicloResumen) => void
}) {
  const nAcciones = 1 + (accionCerrar ? 1 : 0) + (accionReabrir ? 1 : 0)
  const columnas: ColumnDef<CicloResumen>[] = [
    ...(territorial
      ? [
          {
            id: "establecimiento",
            accessorFn: (c: CicloResumen) => c.establecimiento ?? "",
            header: "Establecimiento",
            meta: { label: "Establecimiento" },
            enableSorting: false,
            cell: ({ row }: { row: { original: CicloResumen } }) => (
              <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.establecimiento}</span>
            ),
          } satisfies ColumnDef<CicloResumen>,
        ]
      : []),
    {
      id: "anio",
      accessorKey: "anio",
      header: "Año",
      meta: { label: "Año" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{row.original.anio}</span>,
    },
    { id: "calendario", accessorKey: "calendario", header: "Calendario", meta: { label: "Calendario" }, enableSorting: false },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado",
      meta: { label: "Estado" },
      enableSorting: false,
      cell: ({ row }) => <EstadoCicloBadge estado={row.original.estado} />,
    },
    numero("participantes", "Participantes"),
    numero("valoradas", "Valoradas"),
    numero("notificadas", "Notificadas"),
    numero("enFirme", "En firme"),
    numero("excluidas", "Excluidas"),
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(nAcciones),
      cell: ({ row }) => {
        const c = row.original
        const nombre = territorial ? `${c.establecimiento} ${c.anio}` : String(c.anio)
        const acciones: AccionFila[] = [{ id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => onVer(c) }]
        if (accionCerrar) {
          acciones.push({
            id: "cerrar",
            label: "Cerrar ciclo",
            icon: <LockIcon />,
            disabled: !c.puedeCerrar,
            motivo: c.estado === "CERRADO" ? "El ciclo ya está cerrado." : null,
            onSelect: () => onCerrar(c),
          })
        }
        if (accionReabrir) {
          acciones.push({
            id: "reabrir",
            label: "Reabrir ciclo",
            icon: <LockOpenIcon />,
            disabled: !c.puedeReabrir,
            motivo: c.estado !== "CERRADO" ? "Solo se reabre un ciclo Cerrado." : null,
            onSelect: () => onReabrir(c),
          })
        }
        return <AccionesFila etiqueta={`Acciones del ciclo ${nombre}`} acciones={acciones} />
      },
    },
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: datos?.rows ?? [],
    pageCount: datos?.pageCount ?? 1,
    getRowId: (r) => String(r.id),
    pageIndex: page,
    pageSize,
    goToPage: onPage,
    setPageSize: onPageSize,
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: territorial ? "desempeno-ciclos-establecimientos-column-visibility" : "desempeno-ciclos-column-visibility",
  })

  return (
    <>
      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={onRetry}
        errorMessage={error ? getErrorMessage(error) : undefined}
        emptyMessage={hayFiltros ? "No hay ciclos para los filtros aplicados." : "No hay ciclos de evaluación."}
      />
      <Pagination
        pageIndex={page}
        pageCount={datos?.pageCount ?? 1}
        canPrev={page > 0}
        canNext={page < (datos?.pageCount ?? 1) - 1}
        onPageChange={onPage}
        totalCount={datos?.totalCount ?? 0}
        pageSize={pageSize}
        onPageSizeChange={onPageSize}
        viewOptions={<DataTableViewOptions table={table} />}
      />
    </>
  )
}
