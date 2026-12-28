"use no memo"

import { useNavigate } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { Badge } from "@/components/ui/badge"
import { EyeIcon, PencilIcon } from "@/components/ui/icons"
import { DataTableColumnHeader } from "@/components/data-table"
import { toSentenceCase } from "@/lib/utils"
import { paths } from "@/config/paths"

import type { Establishment } from "@/features/establishment/institution/api/types/establishment"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

function ActionsCell({ establishment }: { establishment: Establishment }) {
  const navigate = useNavigate()
  const { puedeVer, puedeEditar } = useMenuPermission("ESTABLECIMIENTO", { onlineOnlyWrites: true })

  return (
    <AccionesFila
      etiqueta={`Acciones de ${establishment.name}`}
      acciones={[
        {
          id: "ver",
          label: "Ver detalle",
          icon: <EyeIcon />,
          onSelect: () =>
            navigate({ to: paths.app.establishments.detail.getHref(establishment.id), search: (prev) => prev }),
          disabled: !puedeVer,
        },
        {
          id: "modificar",
          label: "Modificar",
          icon: <PencilIcon />,
          onSelect: () =>
            navigate({ to: paths.app.establishments.edit.getHref(establishment.id), search: (prev) => prev }),
          disabled: !puedeEditar,
        },
      ]}
    />
  )
}

// Columnas del informe de diseño, 2: nombre, DANE, NIT, municipio, sector y administrador del establecimiento.
export const columns: ColumnDef<Establishment>[] = [
  {
    accessorKey: "name",
    id: "name",
    meta: { label: "Nombre del establecimiento" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Nombre del establecimiento" />
    ),
    cell: ({ row }) => (
      <div className="flex flex-col items-start gap-1">
        <p className="font-bold">{toSentenceCase(row.original.name)}</p>
        {row.original.dePrueba ? (
          <Badge variant="soft" color="info">
            De prueba
          </Badge>
        ) : null}
      </div>
    ),
  },
  {
    accessorKey: "dane",
    id: "dane",
    meta: { label: "Código DANE" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Código DANE" />
    ),
  },
  {
    accessorKey: "nit",
    id: "nit",
    meta: { label: "NIT", prioridad: "baja" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="NIT" />
    ),
  },
  {
    accessorKey: "municipality",
    id: "municipality",
    meta: { label: "Municipio" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Municipio" />
    ),
    cell: ({ row }) => (
      <div className="whitespace-normal [overflow-wrap:anywhere]" title={`${row.original.municipality} (${row.original.department})`}>
        {toSentenceCase(row.original.municipality)}
      </div>
    ),
  },
  {
    accessorKey: "sector",
    id: "sector",
    meta: { label: "Sector", prioridad: "baja" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Sector" />
    ),
    cell: ({ row }) =>
      row.original.sector ? (
        <Badge variant="soft" color={row.original.sector === "Oficial" ? "info" : "neutral"}>
          {row.original.sector}
        </Badge>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    accessorKey: "rector",
    id: "rector",
    meta: { label: "Administrador del establecimiento" },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Administrador del establecimiento" />
    ),
    cell: ({ row }) =>
      row.original.rector ? (
        <div className="whitespace-normal [overflow-wrap:anywhere]">{toSentenceCase(row.original.rector)}</div>
      ) : (
        <span className="text-muted-foreground">Sin administrador</span>
      ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Acciones</span>,
    cell: ({ row }) => <ActionsCell establishment={row.original} />,
    enableSorting: false,
    enableHiding: false,
    size: anchoAccionesFila(2),
  },
]
