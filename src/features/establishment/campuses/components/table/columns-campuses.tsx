import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { useNavigate } from "@tanstack/react-router"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { EyeIcon, PauseCircleIcon, PencilIcon, PlayCircleIcon } from "@/components/ui/icons"
import { DataTableColumnHeader } from "@/components/data-table"
import { paths } from "@/config/paths"

import type { CampusRow } from "@/features/establishment/campuses/api/types/campus"
import { CampusStatusBadge, PrincipalBadge } from "@/features/establishment/campuses/components/campus-badges"
import { ChangeCampusStatusDialog } from "@/features/establishment/campuses/components/dialogs/dialog-change-status"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

// Sin permiso de edición, Modificar e Inactivar/Activar se ven deshabilitados (reglas de UI).
function ActionsCell({ campus }: { campus: CampusRow }) {
  const { puedeEditar } = useMenuPermission("SEDES_EDUCATIVAS", { onlineOnlyWrites: true })
  const navigate = useNavigate()
  const [changingStatus, setChangingStatus] = useState(false)
  const activa = campus.status === "A"

  return (
    <>
      <AccionesFila
        etiqueta={`Acciones de la sede ${campus.name}`}
        acciones={[
          {
            id: "ver",
            label: "Ver detalle",
            icon: <EyeIcon />,
            onSelect: () => navigate({ to: paths.app.establishments.campusDetail.getHref(campus.id) }),
          },
          {
            id: "modificar",
            label: "Modificar",
            icon: <PencilIcon />,
            onSelect: () => navigate({ to: paths.app.establishments.campusEdit.getHref(campus.id) }),
            disabled: !puedeEditar,
          },
          {
            id: "estado",
            label: activa ? "Inactivar" : "Activar",
            icon: activa ? <PauseCircleIcon /> : <PlayCircleIcon />,
            onSelect: () => setChangingStatus(true),
            disabled: !puedeEditar,
          },
        ]}
      />
      {puedeEditar ? (
        <ChangeCampusStatusDialog campus={campus} open={changingStatus} onOpenChange={setChangingStatus} />
      ) : null}
    </>
  )
}

/** Columnas del informe de diseño, 3: consecutivo, nombre, DANE antiguo, zona, jornadas y estado. */
export const columns: ColumnDef<CampusRow>[] = [
  {
    accessorKey: "consecutive",
    id: "consecutive",
    meta: { label: "Consecutivo" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Consecutivo" className="justify-center text-center" />,
    cell: ({ row }) => <div className="text-center tabular-nums">{row.original.consecutive}</div>,
  },
  {
    accessorKey: "name",
    id: "name",
    meta: { label: "Nombre de la sede", tarjeta: "titulo" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Nombre de la sede" />,
    cell: ({ row }) => (
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="min-w-0 whitespace-normal [overflow-wrap:anywhere]" title={row.original.establishmentName}>
          {row.original.name}
        </span>
        {row.original.isPrincipal ? <PrincipalBadge /> : null}
      </div>
    ),
  },
  {
    accessorKey: "dane",
    id: "dane",
    meta: { label: "Código DANE antiguo", prioridad: "baja" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Código DANE antiguo" />,
    cell: ({ row }) => <span className="tabular-nums">{row.original.dane}</span>,
  },
  {
    accessorKey: "zoneName",
    id: "zone",
    meta: { label: "Zona" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Zona" />,
  },
  {
    accessorKey: "workSchedules",
    id: "workSchedules",
    meta: { label: "Jornadas" },
    enableSorting: false,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Jornadas" />,
    cell: ({ row }) => <div className="whitespace-normal [overflow-wrap:anywhere]">{row.original.workSchedules || "—"}</div>,
  },
  {
    accessorKey: "status",
    id: "status",
    meta: { label: "Estado" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
    cell: ({ row }) => <CampusStatusBadge status={row.original.status} />,
  },
  {
    id: "actions",
    enableHiding: false,
    enableSorting: false,
    size: anchoAccionesFila(3),
    header: () => <span className="sr-only">Acciones</span>,
    cell: ({ row }) => <ActionsCell campus={row.original} />,
  },
]
