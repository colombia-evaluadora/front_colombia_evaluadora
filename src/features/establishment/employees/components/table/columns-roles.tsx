"use no memo"

import type { ColumnDef } from "@tanstack/react-table"
import { useNavigate } from "@tanstack/react-router"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { Badge } from "@/components/ui/badge"
import {
  CalendarIcon,
  PauseCircleIcon,
  PlayCircleIcon,
  ShieldIcon,
  TrashIcon,
} from "@/components/ui/icons"
import { DataTableColumnHeader } from "@/components/data-table"
import { paths } from "@/config/paths"

import type { RolAsignado } from "@/features/establishment/employees/api/types/rol-asignado"
import {
  DIAS_AVISO_VENCIMIENTO,
  fechaCorta,
} from "@/features/establishment/employees/utils/rol-asignado"

export type AccionRol = "inactivar" | "activar" | "prorrogar" | "eliminar"

interface RolesColumnsOptions {
  funcionarioId: number
  establishmentId: number
  onAction: (accion: AccionRol, rol: RolAsignado) => void
}

const ACCIONES_ROL = 4

/**
 * Acciones de un rol asignado (E.3.ROL.1) con el componente común: siempre las mismas cuatro; la que no aplica va
 * deshabilitada. Un rol asignado desde el Establecimiento (Regla 83) prevalece sobre eso y no tiene acciones aquí:
 * la celda queda vacía y no se muestra el menú.
 */
function ActionsCell({
  rol,
  funcionarioId,
  establishmentId,
  onAction,
}: { rol: RolAsignado } & RolesColumnsOptions) {
  const navigate = useNavigate()
  if (rol.principalDe) return null
  const activo = rol.status === "ACTIVO"
  const bloqueado = !rol.canManage
  return (
    <AccionesFila
      etiqueta={`Acciones del rol ${rol.roleName}`}
      acciones={[
        {
          id: "estado",
          label: activo ? "Inactivar" : "Activar",
          icon: activo ? <PauseCircleIcon /> : <PlayCircleIcon />,
          onSelect: () => onAction(activo ? "inactivar" : "activar", rol),
          disabled: bloqueado,
        },
        {
          id: "permisos",
          label: "Permisos",
          icon: <ShieldIcon />,
          onSelect: () =>
            navigate({
              to: paths.app.establishments.officialRolePermissions.getHref(funcionarioId, rol.id),
              search: { establecimiento: establishmentId },
            }),
          disabled: bloqueado || !rol.canRestrict,
        },
        {
          id: "prorrogar",
          label: "Prorrogar",
          icon: <CalendarIcon />,
          onSelect: () => onAction("prorrogar", rol),
          // Solo se prorroga un rol con Vigente hasta (Regla 94).
          disabled: bloqueado || !rol.validUntil,
          motivo: rol.validUntil ? null : "El rol no tiene vencimiento.",
        },
        {
          id: "eliminar",
          label: "Eliminar",
          icon: <TrashIcon />,
          onSelect: () => onAction("eliminar", rol),
          disabled: bloqueado,
          destructiva: true,
        },
      ]}
    />
  )
}

/** Marca: el rol del panel del Establecimiento (Regla 83), o que vence pronto o ya venció (Regla 94). */
function Marca({ rol }: { rol: RolAsignado }) {
  if (rol.principalDe) {
    return (
      <Badge variant="soft" color="neutral">
        Asignado desde el Establecimiento
      </Badge>
    )
  }
  if (rol.expired) {
    return (
      <Badge variant="soft" color="destructive">
        Vencido
      </Badge>
    )
  }
  if (rol.daysToExpire != null && rol.daysToExpire <= DIAS_AVISO_VENCIMIENTO) {
    return (
      <Badge variant="soft" color="warning">
        {rol.daysToExpire === 0
          ? "Vence hoy"
          : rol.daysToExpire === 1
            ? "Vence en 1 día"
            : `Vence en ${rol.daysToExpire} días`}
      </Badge>
    )
  }
  return null
}

/** Columnas de Roles y permisos (Sección 4.2): Rol, Sede educativa, Jornada, Vigente hasta, Estado y Marca. */
export function createRolesColumns(options: RolesColumnsOptions): ColumnDef<RolAsignado>[] {
  return [
    {
      accessorKey: "roleName",
      id: "role",
      meta: { label: "Rol" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Rol" />,
      cell: ({ row }) => <span className="font-medium">{row.original.roleName}</span>,
    },
    {
      accessorKey: "campusName",
      id: "campus",
      meta: { label: "Sede educativa" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Sede educativa" />,
      cell: ({ row }) => (
        <div className="max-w-64 whitespace-normal">{row.original.campusName}</div>
      ),
    },
    {
      accessorKey: "workScheduleName",
      id: "workSchedule",
      meta: { label: "Jornada" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Jornada" />,
    },
    {
      accessorKey: "validUntil",
      id: "validUntil",
      meta: { label: "Vigente hasta" },
      // Fechas ISO; sin vencimiento (null) al final en ambos sentidos.
      sortingFn: (a, b, id) => {
        const x = a.getValue<string | null>(id)
        const y = b.getValue<string | null>(id)
        if (!x || !y) return !x && !y ? 0 : !x ? 1 : -1
        return x < y ? -1 : x > y ? 1 : 0
      },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Vigente hasta" />,
      cell: ({ row }) =>
        row.original.validUntil ? (
          <span className="tabular-nums">{fechaCorta(row.original.validUntil)}</span>
        ) : (
          <span className="text-muted-foreground">Sin vencimiento</span>
        ),
    },
    {
      accessorKey: "status",
      id: "status",
      meta: { label: "Estado" },
      enableSorting: false,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) =>
        row.original.status === "ACTIVO" ? (
          <Badge variant="soft" color="success">
            Activo
          </Badge>
        ) : (
          <Badge variant="soft" color="neutral">
            Inactivo
          </Badge>
        ),
    },
    {
      // Con accessorFn para que salga en «Columnas visibles».
      accessorFn: (rol) => rol.principalDe ?? (rol.expired ? "Vencido" : ""),
      id: "mark",
      meta: { label: "Marca" },
      enableSorting: false,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Marca" />,
      cell: ({ row }) => <Marca rol={row.original} />,
    },
    {
      id: "actions",
      enableHiding: false,
      enableSorting: false,
      size: anchoAccionesFila(ACCIONES_ROL),
      cell: ({ row }) => <ActionsCell rol={row.original} {...options} />,
    },
  ]
}
