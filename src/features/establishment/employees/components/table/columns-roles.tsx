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
 * Acciones de un rol asignado (E.3.ROL.1) con el componente común: siempre las mismas cuatro, y la que no aplica va
 * deshabilitada, no oculta (CLAUDE.md §13). Los del panel del Establecimiento no se gestionan aquí (Regla 83).
 */
function ActionsCell({
  rol,
  funcionarioId,
  establishmentId,
  onAction,
}: { rol: RolAsignado } & RolesColumnsOptions) {
  const navigate = useNavigate()
  const activo = rol.status === "ACTIVO"
  const motivo = rol.principalDe ? "Se gestiona desde el Establecimiento." : null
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
          motivo,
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
          motivo,
        },
        {
          id: "prorrogar",
          label: "Prorrogar",
          icon: <CalendarIcon />,
          onSelect: () => onAction("prorrogar", rol),
          // Solo se prorroga un rol con Vigente hasta (Regla 94).
          disabled: bloqueado || !rol.validUntil,
          motivo: motivo ?? (rol.validUntil ? null : "El rol no tiene vencimiento."),
        },
        {
          id: "eliminar",
          label: "Eliminar",
          icon: <TrashIcon />,
          onSelect: () => onAction("eliminar", rol),
          disabled: bloqueado,
          motivo,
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
      enableSorting: false,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Rol" />,
      cell: ({ row }) => <span className="font-medium">{row.original.roleName}</span>,
    },
    {
      accessorKey: "campusName",
      id: "campus",
      meta: { label: "Sede educativa" },
      enableSorting: false,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Sede educativa" />,
      cell: ({ row }) => (
        <div className="max-w-64 whitespace-normal">{row.original.campusName}</div>
      ),
    },
    {
      accessorKey: "workScheduleName",
      id: "workSchedule",
      meta: { label: "Jornada" },
      enableSorting: false,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Jornada" />,
    },
    {
      accessorKey: "validUntil",
      id: "validUntil",
      meta: { label: "Vigente hasta" },
      enableSorting: false,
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
