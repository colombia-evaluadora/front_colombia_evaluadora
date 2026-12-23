"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import type { Anotacion } from "@/features/portal/seguimiento/anotaciones/api/types"
import {
  chipsAnotacion,
  ETIQUETA_TIPO,
  tituloAnotacion,
} from "@/features/portal/seguimiento/anotaciones/utils/anotaciones"
import { ChipEstado } from "@/features/portal/seguimiento/components/chip-estado"
import { fechaOGuion } from "@/features/portal/seguimiento/utils/fechas"

const COLUMNAS: ColumnDef<Anotacion>[] = [
  {
    id: "fecha",
    accessorFn: (a) => fechaOGuion(a.fecha),
    header: "Fecha",
    enableSorting: false,
    meta: { label: "Fecha", tarjeta: "titulo" },
  },
  {
    id: "tipo",
    accessorFn: (a) => ETIQUETA_TIPO[a.tipo],
    header: "Tipo",
    enableSorting: false,
    meta: { label: "Tipo" },
  },
  {
    id: "detalle",
    accessorFn: (a) => `${tituloAnotacion(a)} ${a.detalle ?? ""}`,
    header: "Detalle",
    enableSorting: false,
    meta: { label: "Detalle" },
    cell: ({ row }) => (
      <div className="flex flex-col whitespace-normal [overflow-wrap:anywhere]">
        <span className="font-medium">{tituloAnotacion(row.original)}</span>
        <span className="text-muted-foreground">{row.original.detalle ?? "—"}</span>
      </div>
    ),
  },
  {
    id: "valoracion",
    accessorFn: (a) => chipsAnotacion(a).map((c) => c.etiqueta).join(" "),
    header: "Valoración",
    enableSorting: false,
    meta: { label: "Valoración" },
    cell: ({ row }) => {
      const chips = chipsAnotacion(row.original)
      return chips.length ? (
        <div className="flex flex-wrap gap-1">
          {chips.map((c) => (
            <ChipEstado key={c.etiqueta} {...c} />
          ))}
        </div>
      ) : (
        "—"
      )
    },
  },
  {
    id: "registradoPor",
    accessorFn: (a) => a.registradoPor ?? "—",
    header: "Registrado por",
    enableSorting: false,
    meta: { label: "Registrado por" },
  },
]

export function TablaAnotaciones({ filas }: { filas: Anotacion[] }) {
  return (
    <TablaLocal
      columns={COLUMNAS}
      data={filas}
      getRowId={(a) => `${a.tipo}-${a.id}`}
      emptyMessage="Aún no hay anotaciones ni reconocimientos."
    />
  )
}
