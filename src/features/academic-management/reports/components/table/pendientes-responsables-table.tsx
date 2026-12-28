"use no memo"

import * as React from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { useRotuloArea } from "@/features/academic-management/reports/lib/rotulo-area-context"
import { DataTable } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowRightIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"
import { toPageCount } from "@/lib/pagination"

import { usePendientesResponsablesQuery } from "@/features/academic-management/reports/api/query/use-pendientes-query"
import type { PendienteResponsable } from "@/features/academic-management/reports/api/types"
import { DialogRegistrarExternas } from "@/features/academic-management/reports/components/externa/dialog-registrar-externas"
import { PiePendientes } from "@/features/academic-management/reports/components/table/pie-pendientes"

const PAGE_SIZE = 20

const crearColumnas = (
  onRegistrar: (fila: PendienteResponsable) => void,
  rotuloArea: string,
): ColumnDef<PendienteResponsable>[] => [
  {
    id: "responsable",
    accessorFn: (r) => r.responsable ?? "",
    header: "Resp. enseñ.",
    meta: { label: "Responsable de enseñanza" },
    enableSorting: false,
    cell: ({ row }) =>
      row.original.responsable ?? <span className="italic text-muted-foreground">Sin Responsable de enseñanza</span>,
  },
  {
    id: "grupo",
    accessorFn: (r) => r.grupo,
    header: "Grado/Grupo",
    meta: { label: "Grado/Grupo" },
    enableSorting: false,
  },
  {
    id: "asignatura",
    accessorFn: (r) => r.asignaturaAbrev ?? r.asignatura,
    header: rotuloArea,
    meta: { label: rotuloArea },
    enableSorting: false,
    cell: ({ row }) => (
      <Tooltip>
        <TooltipTrigger className="outline-none">{row.original.asignaturaAbrev ?? row.original.asignatura}</TooltipTrigger>
        <TooltipContent>{row.original.asignatura}</TooltipContent>
      </Tooltip>
    ),
  },
  {
    id: "motivo",
    accessorFn: (r) => r.causa,
    header: "Motivo",
    meta: { label: "Motivo" },
    enableSorting: false,
    cell: ({ row }) => (
      <Badge variant="soft" color="warning">
        {row.original.causa}
      </Badge>
    ),
  },
  {
    id: "estudiantes",
    accessorFn: (r) => r.estudiantes,
    header: () => <span className="block text-center">Estud.</span>,
    meta: { label: "Estudiantes" },
    enableSorting: false,
    cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.estudiantes}</span>,
  },
  {
    id: "registrar",
    accessorFn: (r) => r.puedeRegistrarExterna,
    header: "",
    meta: { label: "Registrar notas externas" },
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) =>
      row.original.puedeRegistrarExterna ? (
        <Button type="button" variant="link" color="primary" size="xs" onClick={() => onRegistrar(row.original)}>
          Registrar notas externas
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      ) : null,
  },
]

interface Props {
  grupos: number[]
  periodoId: number
}

/** A.5.PEN.2: pestaña «Por Responsable de enseñanza», paginada en el servidor. */
export function PendientesResponsablesTable({ grupos, periodoId }: Props) {
  const [pageIndex, setPageIndex] = React.useState(0)
  const [registrar, setRegistrar] = React.useState<PendienteResponsable | null>(null)
  const rotuloArea = useRotuloArea()
  const columnas = React.useMemo(() => crearColumnas(setRegistrar, rotuloArea), [rotuloArea])
  const periodos = React.useMemo(() => [periodoId], [periodoId])
  const query = usePendientesResponsablesQuery({ grupos, periodos, pageIndex, pageSize: PAGE_SIZE })
  const rows = React.useMemo(() => query.data?.rows ?? [], [query.data])
  const total = query.data?.total ?? 0
  const pageCount = toPageCount(total, PAGE_SIZE)

  const { table } = useDataTable({
    columns: columnas,
    data: rows,
    pageCount,
    getRowId: (r) => `${r.funcionarioId ?? "x"}-${r.grupoId}-${r.asignaturaId}-${r.causaCodigo}`,
    pageIndex,
    pageSize: PAGE_SIZE,
    goToPage: setPageIndex,
    setPageSize: () => undefined,
    sorting: [],
    setSorting: () => undefined,
  })

  return (
    <>
      <div className="flex-1 overflow-auto px-8">
        <DataTable
          table={table}
          isPending={query.isPending}
          isError={query.isError}
          onRetry={() => void query.refetch()}
          errorMessage={query.isError ? getErrorMessage(query.error) : undefined}
          emptyMessage="No hay evaluaciones pendientes en este período."
        />
      </div>
      <PiePendientes
        mostrados={rows.length}
        total={total}
        pageIndex={pageIndex}
        pageCount={pageCount}
        onPageChange={setPageIndex}
        vista="responsables"
        grupos={grupos}
        periodoId={periodoId}
      />
      <DialogRegistrarExternas
        open={registrar != null}
        onOpenChange={(open) => !open && setRegistrar(null)}
        grupoId={registrar?.grupoId ?? 0}
        grupoEtiqueta={registrar?.grupo ?? ""}
        periodos={registrar ? [{ id: registrar.periodoId, nombre: registrar.periodo }] : []}
      />
    </>
  )
}
