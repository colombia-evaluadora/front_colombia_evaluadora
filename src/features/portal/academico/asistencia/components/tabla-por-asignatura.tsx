"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import type { ResumenAsignatura } from "@/features/portal/academico/utils/asistencia"

const numerica = (id: keyof ResumenAsignatura, titulo: string): ColumnDef<ResumenAsignatura> => ({
  id,
  accessorFn: (r) => r[id],
  header: () => <span className="flex justify-center">{titulo}</span>,
  enableSorting: false,
  meta: { label: titulo },
  cell: ({ row }) => <span className="block text-center tabular-nums">{row.original[id]}</span>,
})

const columnas = (rotuloArea: string): ColumnDef<ResumenAsignatura>[] => [
  { id: "asignatura", accessorKey: "asignatura", header: rotuloArea, enableSorting: false, meta: { label: rotuloArea, tarjeta: "titulo" } },
  numerica("fallas", "Fallas"),
  numerica("justificadas", "Justificadas"),
  numerica("retrasos", "Retrasos"),
]

export function TablaPorAsignatura({ filas, rotuloArea }: { filas: ResumenAsignatura[]; rotuloArea: string }) {
  return <TablaLocal columns={columnas(rotuloArea)} data={filas} getRowId={(f) => f.asignatura} />
}
