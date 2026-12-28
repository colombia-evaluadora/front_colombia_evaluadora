"use no memo"

import * as React from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { WarningIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"
import { toPageCount } from "@/lib/pagination"
import { cn } from "@/lib/utils"

import { usePendientesEstudiantesQuery } from "@/features/academic-management/reports/api/query/use-pendientes-query"
import type { PendienteEstudiante } from "@/features/academic-management/reports/api/types"
import { PiePendientes } from "@/features/academic-management/reports/components/table/pie-pendientes"

const PAGE_SIZE = 20

const columnas: ColumnDef<PendienteEstudiante>[] = [
  {
    id: "estudiante",
    accessorFn: (e) => e.estudiante,
    header: "Estudiante",
    meta: { label: "Estudiante" },
    enableSorting: false,
    cell: ({ row }) => (
      <div className="flex flex-col items-start gap-1 whitespace-normal">
        <span className="font-medium">{row.original.estudiante}</span>
        {row.original.sinNotasNinguna && (
          <Badge variant="soft" color="destructive">
            Sin notas en ninguna asignatura
          </Badge>
        )}
      </div>
    ),
  },
  {
    id: "grupo",
    accessorFn: (e) => e.grupo,
    header: "Grado/Grupo",
    meta: { label: "Grado/Grupo" },
    enableSorting: false,
  },
  {
    id: "asignaturas",
    accessorFn: (e) => e.asignaturas.map((a) => a.abrev ?? a.asignatura).join(" "),
    header: "Asignaturas pendientes",
    meta: { label: "Asignaturas pendientes" },
    enableSorting: false,
    cell: ({ row }) => (
      <div className="flex flex-wrap gap-1 whitespace-normal">
        {row.original.asignaturas.map((a) => (
          <Tooltip key={a.asignatura}>
            <TooltipTrigger render={<Badge variant="outline" color="neutral" />}>{a.abrev ?? a.asignatura}</TooltipTrigger>
            <TooltipContent>
              {a.asignatura} · {a.causa}
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    ),
  },
  {
    id: "pendientes",
    accessorFn: (e) => e.cuantas,
    header: () => <span className="block text-center">Pend.</span>,
    meta: { label: "Pendientes" },
    enableSorting: false,
    cell: ({ row }) => (
      <span
        className={cn(
          "inline-flex w-full items-center justify-center gap-1 tabular-nums",
          row.original.alerta && "font-semibold text-red",
        )}
      >
        {row.original.alerta && <WarningIcon className="size-3.5" />}
        {row.original.cuantas}
      </span>
    ),
  },
  {
    id: "responsables",
    accessorFn: (e) => e.responsables ?? "",
    header: "Resp. enseñ.",
    meta: { label: "Responsable de enseñanza" },
    enableSorting: false,
    cell: ({ row }) => (
      <span className="whitespace-normal">
        {row.original.responsables ?? (
          <span className="italic text-muted-foreground">Sin Responsable de enseñanza</span>
        )}
      </span>
    ),
  },
]

interface Props {
  grupos: number[]
  periodoId: number
}

/** A.5.PEN.3: pestaña «Por estudiante», paginada en el servidor. */
export function PendientesEstudiantesTable({ grupos, periodoId }: Props) {
  const [pageIndex, setPageIndex] = React.useState(0)
  const periodos = React.useMemo(() => [periodoId], [periodoId])
  const query = usePendientesEstudiantesQuery({ grupos, periodos, pageIndex, pageSize: PAGE_SIZE })
  const rows = React.useMemo(() => query.data?.rows ?? [], [query.data])
  const total = query.data?.total ?? 0
  const pageCount = toPageCount(total, PAGE_SIZE)

  const { table } = useDataTable({
    columns: columnas,
    data: rows,
    pageCount,
    getRowId: (e) => String(e.matriculaId),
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
          emptyMessage="No hay estudiantes con evaluaciones pendientes en este período."
        />
      </div>
      <PiePendientes
        mostrados={rows.length}
        total={total}
        pageIndex={pageIndex}
        pageCount={pageCount}
        onPageChange={setPageIndex}
        vista="estudiantes"
        grupos={grupos}
        periodoId={periodoId}
      />
    </>
  )
}
