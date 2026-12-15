"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import type { PerfilTipoActividad } from "@/features/portal/academico/api/types"
import { formatoNota } from "@/features/portal/academico/utils/fechas"

const columnas = (decimales: number): ColumnDef<PerfilTipoActividad>[] => [
  { id: "tipo", accessorKey: "tipo", header: "Tipo de actividad", enableSorting: false, meta: { label: "Tipo de actividad", tarjeta: "titulo" } },
  {
    id: "promedio",
    accessorFn: (r) => r.promedio,
    header: () => <span className="flex justify-center">Promedio</span>,
    enableSorting: false,
    meta: { label: "Promedio" },
    cell: ({ row }) => <span className="block text-center tabular-nums">{formatoNota(row.original.promedio, decimales)}</span>,
  },
  {
    id: "actividades",
    accessorFn: (r) => r.actividades,
    header: () => <span className="flex justify-center">Actividades</span>,
    enableSorting: false,
    meta: { label: "Actividades" },
    cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.actividades}</span>,
  },
]

export function TablaPerfil({ perfil, decimales }: { perfil: PerfilTipoActividad[]; decimales: number }) {
  return <TablaLocal columns={columnas(decimales)} data={perfil} getRowId={(r) => r.tipo} />
}
