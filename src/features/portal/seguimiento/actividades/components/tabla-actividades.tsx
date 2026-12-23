"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import type { ActividadExtracurricular } from "@/features/portal/seguimiento/actividades/api/types"
import { CHIP_INSCRIPCION } from "@/features/portal/seguimiento/actividades/utils/servicio-social"
import { ChipEstado } from "@/features/portal/seguimiento/components/chip-estado"

const COLUMNAS: ColumnDef<ActividadExtracurricular>[] = [
  {
    id: "nombre",
    accessorFn: (a) => a.nombre,
    header: "Actividad",
    enableSorting: false,
    meta: { label: "Actividad", tarjeta: "titulo" },
  },
  {
    id: "horario",
    accessorFn: (a) => a.horario,
    header: "Horario",
    enableSorting: false,
    meta: { label: "Horario" },
    cell: ({ row }) => <span className="whitespace-normal">{row.original.horario || "—"}</span>,
  },
  {
    id: "estado",
    accessorFn: (a) => CHIP_INSCRIPCION[a.estado]?.etiqueta ?? a.estado,
    header: "Estado",
    enableSorting: false,
    meta: { label: "Estado" },
    cell: ({ row }) =>
      CHIP_INSCRIPCION[row.original.estado] ? <ChipEstado {...CHIP_INSCRIPCION[row.original.estado]} /> : null,
  },
]

export function TablaActividades({ actividades }: { actividades: ActividadExtracurricular[] }) {
  return (
    <TablaLocal
      columns={COLUMNAS}
      data={actividades}
      getRowId={(a) => String(a.id)}
      emptyMessage="Aún no tiene actividades inscritas."
    />
  )
}
