"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import { EyeIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import type { GradeGroup } from "@/features/establishment/academic-period/api/types/grade-group"
import { DeleteGradeGroupDialog } from "@/features/establishment/academic-period/components/dialogs/dialog-delete-grade-group"

interface CreateGradeGroupColumnsOptions {
  gradeName?: string
  onOpen: (group: GradeGroup) => void
  readOnly?: boolean
}

// Grupos del grado (Sección 5.3, Regla 103): "Ver o editar" abre la pantalla
// del grupo, con su horario; Eliminar valida antes sus dependencias.
export function createGradeGroupColumns({
  gradeName,
  onOpen,
  readOnly,
}: CreateGradeGroupColumnsOptions): ColumnDef<GradeGroup>[] {
  return [
    {
      id: "codigo",
      accessorKey: "codigo",
      meta: { label: "Grupo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Grupo" />,
      cell: ({ row }) => <span>{row.original.codigo}</span>,
    },
    {
      id: "jornada",
      accessorKey: "jornada",
      meta: { label: "Jornada" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Jornada" />,
      // `jornada` es el código corto; `jornadaName` el nombre que resuelve el back.
      cell: ({ row }) => <span>{row.original.jornadaName ?? row.original.jornada}</span>,
    },
    {
      id: "director",
      accessorKey: "directorName",
      meta: { label: "Responsable de grupo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Responsable de grupo" />,
      cell: ({ row }) => <span>{row.original.directorName || "—"}</span>,
    },
    {
      id: "metodologia",
      accessorKey: "metodologiaName",
      meta: { label: "Metodología" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Metodología" />,
      cell: ({ row }) => <span>{row.original.metodologiaName ?? row.original.metodologia ?? "—"}</span>,
    },
    {
      id: "cupo",
      accessorKey: "cupo",
      meta: { label: "Cupo" },
      header: () => <span className="block text-center">Cupo</span>,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.cupo ?? "—"}</span>,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <Tooltip>
            <TooltipTrigger
              render={<Button variant="ghost" color="neutral" size="icon-sm" onClick={() => onOpen(row.original)} />}
            >
              <span className="sr-only">Ver o editar el grupo {row.original.codigo}</span>
              <EyeIcon />
            </TooltipTrigger>
            <TooltipContent>Ver o editar</TooltipContent>
          </Tooltip>
          {!readOnly && <DeleteGradeGroupDialog gradeGroup={row.original} gradeName={gradeName} />}
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
      size: 96,
    },
  ]
}
