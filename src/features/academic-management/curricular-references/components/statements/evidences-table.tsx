"use no memo"

import type { ColumnDef, SortingState } from "@tanstack/react-table"

import { DataTable } from "@/components/data-table"
import { useDataTable } from "@/hooks/use-data-table"
import { TableSortableHeader, type TableSort } from "@/components/table-sort-header"
import { Badge } from "@/components/ui/badge"
import { PencilIcon, TrashIcon } from "@/components/ui/icons"
import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import type { EvidenceSortKey } from "@/features/academic-management/curricular-references/api/query/use-curricular-evidences"
import type { CurricularEvidence } from "@/features/academic-management/curricular-references/api/types/statement"
import { deArticuloRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { enFrase } from "@/features/academic-management/curricular-references/utils/plural-label"

interface EvidencesTableProps {
  rows: CurricularEvidence[]
  pageSize: number
  /** Rótulo de Nivel 2. */
  levelLabel: string
  sort: TableSort<EvidenceSortKey>
  onSortChange: (sort: TableSort<EvidenceSortKey>) => void
  isPending: boolean
  isError: boolean
  errorMessage?: string
  onRetry: () => void
  emptyMessage: string
  canWrite: boolean
  canDelete: boolean
  /** Por qué no se puede eliminar una ya usada. */
  blockedReason: string
  onEdit: (evidence: CurricularEvidence) => void
  onDelete: (evidence: CurricularEvidence) => void
}

// Orden y paginación los lleva el gestor (encabezados propios y `Pagination`), no la tabla.
const SIN_ORDEN: SortingState = []
const sinAccion = () => {}

/** Tabla de [Nivel 2] del gestor; en celular `DataTable` la pinta como tarjetas. */
export function EvidencesTable({
  rows,
  pageSize,
  levelLabel,
  sort,
  onSortChange,
  isPending,
  isError,
  errorMessage,
  onRetry,
  emptyMessage,
  canWrite,
  canDelete,
  blockedReason,
  onEdit,
  onDelete,
}: EvidencesTableProps) {
  const l2 = enFrase(levelLabel)
  const columns: ColumnDef<CurricularEvidence>[] = [
    {
      id: "numero",
      header: () => <TableSortableHeader title="#" sortKey="numero" sort={sort} onSortChange={onSortChange} />,
      cell: ({ row }) => <span className="font-bold">{row.original.number}</span>,
      meta: { label: "#", numerica: true, className: "w-16" },
    },
    {
      id: "texto",
      header: () => (
        <TableSortableHeader
          title={levelLabel}
          titleClassName="max-w-40 truncate"
          sortKey="texto"
          sort={sort}
          onSortChange={onSortChange}
        />
      ),
      // `!`: la tabla fuerza una sola línea en algunos anchos y se perderían los saltos escritos.
      cell: ({ row }) => <span className="block break-words whitespace-pre-line!">{row.original.text}</span>,
      meta: { label: levelLabel },
    },
    {
      id: "estado",
      header: () => <TableSortableHeader title="Estado" sortKey="estado" sort={sort} onSortChange={onSortChange} />,
      cell: ({ row }) => (
        <Badge
          variant="soft"
          color={row.original.active ? "success" : "neutral"}
          className="rounded-full px-4 py-1.5 text-sm"
        >
          {row.original.active ? "Activo" : "Inactivo"}
        </Badge>
      ),
      meta: { label: "Estado" },
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      size: anchoAccionesFila(2),
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones ${deArticuloRotulo(levelLabel)} ${levelLabel} ${row.original.number}`}
          acciones={[
            {
              id: "editar",
              label: `Editar ${l2}`,
              icon: <PencilIcon />,
              onSelect: () => onEdit(row.original),
              disabled: !canWrite,
            },
            {
              id: "eliminar",
              label: `Eliminar ${l2}`,
              motivo: row.original.canDelete === false ? blockedReason : null,
              icon: <TrashIcon />,
              destructiva: true,
              onSelect: () => onDelete(row.original),
              disabled: !canDelete || row.original.canDelete === false,
            },
          ]}
        />
      ),
    },
  ]

  const { table } = useDataTable({
    data: rows,
    columns,
    pageCount: 1,
    getRowId: (row) => String(row.id),
    pageIndex: 0,
    pageSize,
    goToPage: sinAccion,
    setPageSize: sinAccion,
    sorting: SIN_ORDEN,
    setSorting: sinAccion,
  })

  return (
    <DataTable
      table={table}
      isPending={isPending}
      isError={isError}
      errorMessage={errorMessage}
      onRetry={onRetry}
      emptyMessage={emptyMessage}
      isRowMuted={(row) => !(row.original as CurricularEvidence).active}
      ajustarAlContenido={false}
      growColumnId="texto"
      growColumnClassName="min-w-40 whitespace-normal"
      containerClassName="max-h-[28rem] overflow-y-auto [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10 [&_thead]:bg-background"
    />
  )
}
