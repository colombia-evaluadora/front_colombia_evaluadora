"use no memo"

import type { ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"

import { DataTableColumnHeader } from "@/components/data-table"

import type { UsuarioIngreso } from "@/features/administration/ingresos/api/types/ingreso"
import { CorreoPartible } from "@/features/administration/ingresos/components/correo-partible"
import { EstadoIngresoBadge } from "@/features/administration/ingresos/components/estado-ingreso-badge"

const fechaHora = (iso: string | null) => (iso ? format(new Date(iso), "dd/MM/yyyy HH:mm") : "—")

function columna(id: string, titulo: string, extra: Partial<ColumnDef<UsuarioIngreso>>): ColumnDef<UsuarioIngreso> {
  return {
    id,
    accessorKey: id,
    meta: { label: titulo },
    header: ({ column }) => <DataTableColumnHeader column={column} title={titulo} />,
    ...extra,
  } as ColumnDef<UsuarioIngreso>
}

export function createIngresosColumns({ conEstablecimiento }: { conEstablecimiento: boolean }): ColumnDef<UsuarioIngreso>[] {
  return [
    columna("nombre", "Usuario", {
      meta: { label: "Usuario", className: "min-w-36 whitespace-normal" },
      cell: ({ row }) => (
        <span className="flex flex-col">
          <span className="font-medium">{row.original.nombre}</span>
          {row.original.documento && <span className="text-xs text-muted-foreground">{row.original.documento}</span>}
        </span>
      ),
    }),
    columna("roles", "Rol", { enableSorting: false, meta: { label: "Rol", className: "min-w-32 whitespace-normal" } }),
    ...(conEstablecimiento
      ? [
          columna("establecimientos", "Establecimiento", {
            enableSorting: false,
            meta: { label: "Establecimiento", className: "min-w-36 whitespace-normal" },
            cell: ({ row }) => row.original.establecimientos ?? "—",
          }),
        ]
      : []),
    columna("correo", "Contacto", {
      enableSorting: false,
      cell: ({ row }) => (
        <span className="flex flex-col">
          <CorreoPartible valor={row.original.correo} />
          {row.original.telefono && <span className="text-xs text-muted-foreground">{row.original.telefono}</span>}
        </span>
      ),
    }),
    columna("primerIngreso", "Primer ingreso", { cell: ({ row }) => fechaHora(row.original.primerIngreso) }),
    columna("ultimoIngreso", "Último ingreso", { cell: ({ row }) => fechaHora(row.original.ultimoIngreso) }),
    columna("estado", "Estado", {
      enableSorting: false,
      cell: ({ row }) => (
        <span className="flex flex-col items-start gap-1">
          <EstadoIngresoBadge estado={row.original.estado} />
          {!row.original.cuentaActivada && <span className="text-xs text-muted-foreground">Cuenta sin activar</span>}
        </span>
      ),
    }),
  ]
}
