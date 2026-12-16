"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import type { SancionProceso } from "@/features/portal/seguimiento/procesos/api/types"
import { fechaOGuion } from "@/features/portal/seguimiento/utils/fechas"

const COLUMNAS: ColumnDef<SancionProceso>[] = [
  { id: "nombre", accessorFn: (s) => s.nombre, header: "Sanción", enableSorting: false, meta: { label: "Sanción", tarjeta: "titulo" } },
  { id: "inicio", accessorFn: (s) => fechaOGuion(s.fechaInicio), header: "Inicio", enableSorting: false, meta: { label: "Inicio" } },
  { id: "fin", accessorFn: (s) => fechaOGuion(s.fechaFin), header: "Fin", enableSorting: false, meta: { label: "Fin" } },
  {
    id: "detalle",
    accessorFn: (s) => s.detalle,
    header: "Detalle",
    enableSorting: false,
    meta: { label: "Detalle" },
    cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.detalle || "—"}</span>,
  },
]

export function TablaSanciones({ sanciones }: { sanciones: SancionProceso[] }) {
  return <TablaLocal columns={COLUMNAS} data={sanciones} getRowId={(s) => `${s.nombre}-${s.fechaInicio}`} />
}
