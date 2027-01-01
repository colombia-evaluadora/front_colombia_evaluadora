"use no memo"

import type { ColumnDef } from "@tanstack/react-table"
import { useNavigate } from "@tanstack/react-router"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { Badge } from "@/components/ui/badge"
import { EyeIcon, FilePdfIcon, KeyIcon, PencilIcon, ShieldIcon } from "@/components/ui/icons"
import { DataTableColumnHeader } from "@/components/data-table"
import { paths } from "@/config/paths"
import type { DocumentoCreado } from "@/features/configuracion-reportes/api/types-plantillas"
import { generablesEn } from "@/features/configuracion-reportes/lib/generar"

import {
  ESTADO_FUNCIONARIO_BADGE,
  ESTADO_FUNCIONARIO_LABELS,
} from "@/features/establishment/employees/api/ui-mappings"
import type { EstadoFuncionario, FuncionarioListItem } from "@/features/establishment/employees/api/types/funcionario"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { SinAutorizacionBadge } from "@/features/establishment/employees/components/sin-autorizacion"

interface EmployeeColumnsOptions {
  establishmentId: number | null
  /** E.3.FAC.1: restablecer el segundo factor de un funcionario activo. */
  onRestablecerSegundoFactor?: (employee: FuncionarioListItem) => void
  /** R.2.CRE.6: los documentos creados con fuente Funcionario que el usuario puede generar. */
  documentosCreados?: readonly DocumentoCreado[]
  onGenerarDocumento?: (documento: DocumentoCreado, employee: FuncionarioListItem) => void
}

const ACCIONES_FUNCIONARIO = 4

/** El estado con que el back ofrece los documentos creados (V830.14). */
const ESTADO_PARA_GENERAR: Record<EstadoFuncionario, string> = { A: "ACTIVO", I: "INACTIVO" }

/**
 * Acciones de la fila (E.3.LIS.2), con el componente común: Ver detalle primero y las que no aplican deshabilitadas,
 * no ocultas (CLAUDE.md §13). «Restablecer segundo factor» (E.3.FAC.1) solo se habilita si el backend lo marca: rol
 * con el permiso, segundo factor activo y no es uno mismo.
 */
function ActionsCell({
  employee,
  establishmentId,
  onRestablecerSegundoFactor,
  documentosCreados,
  onGenerarDocumento,
}: { employee: FuncionarioListItem } & EmployeeColumnsOptions) {
  const { puedeEditar } = useMenuPermission("FUNCIONARIOS")
  const navigate = useNavigate()
  const search = { establecimiento: establishmentId ?? undefined }

  return (
    <AccionesFila
      etiqueta={`Acciones del funcionario ${employee.name}`}
      acciones={[
        {
          id: "ver",
          label: "Ver detalle",
          icon: <EyeIcon />,
          onSelect: () =>
            navigate({ to: paths.app.establishments.officialDetail.getHref(employee.id), search }),
        },
        {
          id: "modificar",
          label: "Modificar",
          icon: <PencilIcon />,
          onSelect: () =>
            navigate({ to: paths.app.establishments.officialEdit.getHref(employee.id), search }),
          disabled: !puedeEditar,
        },
        {
          id: "roles",
          label: "Roles y permisos",
          icon: <ShieldIcon />,
          onSelect: () =>
            navigate({ to: paths.app.establishments.officialRoles.getHref(employee.id), search }),
          disabled: !puedeEditar,
        },
        {
          id: "segundo-factor",
          label: "Restablecer segundo factor",
          icon: <KeyIcon />,
          onSelect: () => onRestablecerSegundoFactor?.(employee),
          disabled: !employee.canResetSecondFactor || !onRestablecerSegundoFactor,
        },
        ...generablesEn(documentosCreados, ESTADO_PARA_GENERAR[employee.status]).map((documento, i) => ({
          id: `generar-${documento.id}`,
          label: documento.accion,
          icon: <FilePdfIcon />,
          separada: i === 0,
          onSelect: () => onGenerarDocumento?.(documento, employee),
        })),
      ]}
    />
  )
}

/** Columnas de la Sección 4: Documento, Nombre, Roles, Designaciones y Estado. */
export function createColumns(options: EmployeeColumnsOptions): ColumnDef<FuncionarioListItem>[] {
  return [
    {
      accessorKey: "documentNumber",
      id: "document",
      meta: { label: "Documento", prioridad: "baja" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Documento" />,
      cell: ({ row }) => (
        <span className="whitespace-nowrap tabular-nums">
          {row.original.dataRestricted
            ? "—"
            : [row.original.documentType, row.original.documentNumber].filter(Boolean).join(" ")}
        </span>
      ),
    },
    {
      accessorKey: "name",
      id: "name",
      meta: { label: "Nombre" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Nombre" />,
      cell: ({ row }) => (
        <div className="flex min-w-0 flex-col items-start gap-1">
          <span className="whitespace-normal">{row.original.name}</span>
          {row.original.isSupport ? (
            <Badge variant="outline" color="neutral">
              Usuario de soporte
            </Badge>
          ) : null}
          {row.original.dataRestricted ? <SinAutorizacionBadge /> : null}
        </div>
      ),
    },
    {
      accessorKey: "roles",
      id: "roles",
      meta: { label: "Roles" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Roles" />,
      cell: ({ row }) => <div className="max-w-xs min-w-36 whitespace-normal">{row.original.roles.join(", ") || "—"}</div>,
    },
    {
      accessorKey: "designations",
      id: "designations",
      meta: { label: "Designaciones", prioridad: "baja" },
      enableSorting: false,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Designaciones" />,
      cell: ({ row }) => (
        <div className="max-w-xs">{row.original.designations.join(", ") || "—"}</div>
      ),
    },
    {
      accessorKey: "status",
      id: "status",
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => (
        <Badge {...ESTADO_FUNCIONARIO_BADGE[row.original.status]}>
          {ESTADO_FUNCIONARIO_LABELS[row.original.status]}
        </Badge>
      ),
    },
    {
      id: "actions",
      enableHiding: false,
      enableSorting: false,
      size: anchoAccionesFila(ACCIONES_FUNCIONARIO + (options.documentosCreados?.length ?? 0)),
      cell: ({ row }) => <ActionsCell employee={row.original} {...options} />,
    },
  ]
}
