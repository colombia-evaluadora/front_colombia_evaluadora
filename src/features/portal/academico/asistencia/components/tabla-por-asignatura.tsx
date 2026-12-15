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

const COLUMNAS: ColumnDef<ResumenAsignatura>[] = [
  { id: "asignatura", accessorKey: "asignatura", header: "Asignatura", enableSorting: false, meta: { label: "Asignatura", tarjeta: "titulo" } },
  numerica("fallas", "Fallas"),
  numerica("justificadas", "Justificadas"),
  numerica("retrasos", "Retrasos"),
]

export function TablaPorAsignatura({ filas }: { filas: ResumenAsignatura[] }) {
  return <TablaLocal columns={COLUMNAS} data={filas} getRowId={(f) => f.asignatura} />
}
