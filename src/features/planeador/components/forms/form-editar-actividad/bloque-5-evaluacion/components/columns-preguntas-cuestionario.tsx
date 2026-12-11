"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { DataTableColumnHeader } from "@/components/data-table"
import { ArrowDownIcon, ArrowUpIcon, PencilIcon, TrashIcon } from "@/components/ui/icons"
import type { CuestionarioBorradorPregunta } from "@/features/planeador/api/types/cuestionario"
import { formatoPuntaje } from "@/features/planeador/lib/instrumento-faltantes"

interface PreguntasColumnsOptions {
  /** Solo lectura o sin permiso: las acciones se ven deshabilitadas. */
  bloqueado: boolean
  total: number
  onEditar: (indice: number) => void
  onMover: (indice: number, delta: -1 | 1) => void
  onQuitar: (indice: number) => void
}

export function createPreguntasColumns({
  bloqueado,
  total,
  onEditar,
  onMover,
  onQuitar,
}: PreguntasColumnsOptions): ColumnDef<CuestionarioBorradorPregunta>[] {
  return [
    {
      id: "numero",
      accessorFn: (_pregunta, indice) => indice + 1,
      enableSorting: false,
      enableHiding: false,
      meta: { label: "#" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="#" />,
      cell: ({ row }) => <span className="tabular-nums">{row.index + 1}</span>,
    },
    {
      id: "tipo",
      accessorFn: (pregunta) => pregunta.tipo,
      enableSorting: false,
      enableHiding: false,
      meta: { label: "Tipo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo" />,
    },
    {
      id: "puntaje",
      accessorFn: (pregunta) => formatoPuntaje(pregunta.puntajeMax ?? 0),
      enableSorting: false,
      enableHiding: false,
      meta: { label: "Puntaje" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Puntaje" />,
      cell: ({ row }) => <span className="block text-center tabular-nums">{formatoPuntaje(row.original.puntajeMax ?? 0)}</span>,
    },
    {
      id: "enunciado",
      accessorFn: (pregunta) => pregunta.enunciado,
      enableSorting: false,
      enableHiding: false,
      meta: { label: "Enunciado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Enunciado" />,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.enunciado}</span>,
    },
    {
      id: "actions",
      size: anchoAccionesFila(4),
      enableHiding: false,
      enableSorting: false,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const indice = row.index
        const acciones: AccionFila[] = [
          { id: "editar", label: "Editar pregunta", icon: <PencilIcon />, disabled: bloqueado, onSelect: () => onEditar(indice) },
          {
            id: "subir",
            label: "Subir pregunta",
            icon: <ArrowUpIcon />,
            disabled: bloqueado || indice === 0,
            onSelect: () => onMover(indice, -1),
          },
          {
            id: "bajar",
            label: "Bajar pregunta",
            icon: <ArrowDownIcon />,
            disabled: bloqueado || indice === total - 1,
            onSelect: () => onMover(indice, 1),
          },
          {
            id: "quitar",
            label: "Quitar pregunta",
            icon: <TrashIcon />,
            destructiva: true,
            disabled: bloqueado,
            onSelect: () => onQuitar(indice),
          },
        ]
        return <AccionesFila etiqueta={`Acciones de la pregunta ${indice + 1}`} acciones={acciones} />
      },
    },
  ]
}
