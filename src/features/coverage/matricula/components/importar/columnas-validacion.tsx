"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"

import type { FilaValidacion, TipoImportacion } from "@/features/coverage/matricula/api/importaciones"
import { RESULTADO_UI } from "@/features/coverage/matricula/lib/importar-ui"

const texto = (v: string | null | undefined) => <span className="whitespace-normal">{v || "—"}</span>

export const etiquetaResultado = (f: FilaValidacion) => {
  const ui = RESULTADO_UI[f.resultado]
  return f.resultado === "DISCORDANTE" && f.detalle ? `${ui.label}: ${f.detalle.toLowerCase()}` : ui.label
}

/** Columnas de la validación previa (C.1.IMP.3, 9, 9a y 11). */
export function columnasValidacion(tipo: TipoImportacion, veCondicion: boolean): ColumnDef<FilaValidacion>[] {
  const resultado: ColumnDef<FilaValidacion> = {
    id: "resultado",
    accessorFn: (r) => RESULTADO_UI[r.resultado].label,
    header: "Resultado",
    enableSorting: false,
    meta: { label: "Resultado" },
    cell: ({ row }) => (
      // En un <span>: Badge pasa a minúsculas los textos planos y aquí van siglas («SIMAT»).
      <Badge variant="soft" color={RESULTADO_UI[row.original.resultado].color} className="text-xs font-medium tracking-normal">
        <span>{etiquetaResultado(row.original)}</span>
      </Badge>
    ),
  }
  const documento: ColumnDef<FilaValidacion> = {
    id: "documento",
    accessorFn: (r) => r.documento,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Documento" />,
    meta: { label: "Documento" },
    cell: ({ row }) => <span className="tabular-nums">{row.original.documento}</span>,
  }
  const estudiante: ColumnDef<FilaValidacion> = {
    id: "estudiante",
    accessorFn: (r) => r.estudiante,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Estudiante" />,
    meta: { label: "Estudiante" },
    cell: ({ row }) => (
      <div className="whitespace-normal">
        <div>{row.original.estudiante}</div>
        {row.original.advertencia && (
          <Badge variant="soft" color="warning" className="text-xs font-medium tracking-normal">
            Con advertencia
          </Badge>
        )}
      </div>
    ),
  }
  if (tipo === "SIMAT") {
    return [
      documento,
      estudiante,
      {
        id: "simat",
        accessorFn: (r) => r.segunSimat,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Según el SIMAT" />,
        meta: { label: "Según el SIMAT" },
        cell: ({ row }) =>
          texto(row.original.segunSimat ?? (row.original.resultado === "CON_ERROR" ? row.original.detalle : null)),
      },
      {
        id: "plataforma",
        accessorFn: (r) => r.segunPlataforma,
        header: ({ column }) => <DataTableColumnHeader column={column} title="Según la plataforma" />,
        meta: { label: "Según la plataforma" },
        cell: ({ row }) => texto(row.original.segunPlataforma),
      },
      resultado,
    ]
  }
  const condicion: ColumnDef<FilaValidacion>[] = veCondicion
    ? [
        {
          id: "condicion",
          accessorFn: (r) => r.condicion,
          header: ({ column }) => <DataTableColumnHeader column={column} title="Condición especial" />,
          meta: { label: "Condición especial" },
          cell: ({ row }) => texto(row.original.condicion),
        },
      ]
    : []
  return [
    {
      id: "fila",
      accessorFn: (r) => r.fila,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fila" className="justify-center" />,
      meta: { label: "Fila" },
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.fila ?? "—"}</span>,
    },
    documento,
    estudiante,
    ...condicion,
    resultado,
    {
      id: "detalle",
      accessorFn: (r) => r.advertencia ?? r.detalle,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Detalle" />,
      meta: { label: "Detalle" },
      cell: ({ row }) => texto(row.original.advertencia ?? row.original.detalle),
    },
  ]
}
