"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import type { ItemCompromiso } from "@/features/portal/seguimiento/compromisos/api/types"
import { fechaOGuion } from "@/features/portal/seguimiento/utils/fechas"

const COLUMNAS: ColumnDef<ItemCompromiso>[] = [
  {
    id: "orden",
    accessorFn: (i) => i.orden,
    header: "#",
    enableSorting: false,
    meta: { label: "N.º", tarjeta: "oculta" },
    cell: ({ row }) => <span className="tabular-nums">{row.original.orden}</span>,
  },
  {
    id: "descripcion",
    accessorFn: (i) => i.descripcion,
    header: "Compromiso",
    enableSorting: false,
    meta: { label: "Compromiso", tarjeta: "titulo" },
    cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.descripcion}</span>,
  },
  {
    id: "responsable",
    accessorFn: (i) => i.responsable,
    header: "Responsable",
    enableSorting: false,
    meta: { label: "Responsable" },
  },
  {
    id: "plazo",
    accessorFn: (i) => fechaOGuion(i.plazo),
    header: "Plazo",
    enableSorting: false,
    meta: { label: "Plazo" },
  },
]

export function TablaItemsCompromiso({ items }: { items: ItemCompromiso[] }) {
  return <TablaLocal columns={COLUMNAS} data={items} getRowId={(i) => String(i.orden)} />
}
