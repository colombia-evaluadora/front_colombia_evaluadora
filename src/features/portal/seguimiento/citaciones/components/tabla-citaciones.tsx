"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { CheckIcon } from "@/components/ui/icons"
import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import { BotonEnLinea } from "@/features/portal/seguimiento/components/boton-en-linea"
import { ChipEstado } from "@/features/portal/seguimiento/components/chip-estado"
import type { Citacion } from "@/features/portal/seguimiento/citaciones/api/types"
import { CHIP_CITACION } from "@/features/portal/seguimiento/citaciones/utils/citaciones"
import { fechaYHora } from "@/features/portal/seguimiento/utils/fechas"

interface Acciones {
  onConfirmar: (citacion: Citacion) => void
  confirmandoId: number | null
}

const crearColumnas = ({ onConfirmar, confirmandoId }: Acciones): ColumnDef<Citacion>[] => [
  {
    id: "fechaHora",
    accessorFn: (c) => fechaYHora(c.fechaHora),
    header: "Fecha y hora",
    enableSorting: false,
    meta: { label: "Fecha y hora", tarjeta: "titulo" },
  },
  {
    id: "lugar",
    accessorFn: (c) => c.lugar,
    header: "Lugar",
    enableSorting: false,
    meta: { label: "Lugar" },
    cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.lugar}</span>,
  },
  {
    id: "motivo",
    accessorFn: (c) => c.motivo,
    header: "Motivo",
    enableSorting: false,
    meta: { label: "Motivo" },
    cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.motivo}</span>,
  },
  {
    id: "estado",
    accessorFn: (c) => CHIP_CITACION[c.estado].etiqueta,
    header: "Estado",
    enableSorting: false,
    meta: { label: "Estado" },
    cell: ({ row }) => <ChipEstado {...CHIP_CITACION[row.original.estado]} />,
  },
  {
    id: "confirmar",
    header: "",
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) =>
      row.original.estado === "PROGRAMADA" ? (
        <BotonEnLinea
          size="sm"
          disabled={!row.original.puedeConfirmar || confirmandoId === row.original.id}
          onClick={() => onConfirmar(row.original)}
        >
          <CheckIcon data-icon="inline-start" />
          Confirmar que la recibí
        </BotonEnLinea>
      ) : null,
  },
]

export function TablaCitaciones({ filas, ...acciones }: { filas: Citacion[] } & Acciones) {
  return (
    <TablaLocal
      columns={crearColumnas(acciones)}
      data={filas}
      getRowId={(c) => String(c.id)}
      emptyMessage="Aún no hay citaciones."
    />
  )
}
