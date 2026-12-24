import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { ChatTextIcon, EyeIcon } from "@/components/ui/icons"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import type { OrientacionRecibida } from "@/features/establishment/institution/api/types/orientacion"
import { EstadoOrientacionBadge } from "@/features/establishment/institution/components/orientaciones/estado-orientacion-badge"
import { fechaCorta } from "@/features/establishment/institution/utils/orientaciones"

interface ColumnsOptions {
  onVer: (orientacion: OrientacionRecibida) => void
  onResponder: (orientacion: OrientacionRecibida) => void
  puedeResponder: boolean
}

/**
 * Columnas de Orientaciones (informe, 2.3). Los ids de las ordenables son los que acepta el backend en
 * `SORTING.ID`; Estado no se ordena.
 */
export function createOrientacionesColumns({ onVer, onResponder, puedeResponder }: ColumnsOptions) {
  const columns: ColumnDef<OrientacionRecibida>[] = [
    {
      accessorKey: "fechaEnvio",
      id: "fechaEnvio",
      meta: { label: "Fecha de envío" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha de envío" />,
      cell: ({ row }) => (
        <span className="tabular-nums">{fechaCorta(row.original.fechaEnvio)}</span>
      ),
    },
    {
      accessorKey: "tema",
      id: "tema",
      meta: { label: "Tema" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Tema" />,
    },
    {
      accessorKey: "orientacion",
      id: "orientacion",
      meta: { label: "Orientación" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Orientación" />,
      cell: ({ row }) => (
        <span className="block whitespace-normal [overflow-wrap:anywhere]" title={row.original.orientacion}>
          {row.original.orientacion}
        </span>
      ),
    },
    {
      accessorKey: "enviadaPor",
      id: "enviadaPor",
      meta: { label: "Enviada por" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Enviada por" />,
    },
    {
      accessorKey: "estado",
      id: "estado",
      meta: { label: "Estado" },
      enableSorting: false,
      header: "Estado",
      cell: ({ row }) => <EstadoOrientacionBadge estado={row.original.estado} />,
    },
    {
      accessorKey: "fechaAtencion",
      id: "fechaAtencion",
      meta: { label: "Fecha de atención", prioridad: "baja" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha de atención" />,
      cell: ({ row }) => (
        <span className="tabular-nums">{fechaCorta(row.original.fechaAtencion)}</span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(2),
      cell: ({ row }) => {
        const orientacion = row.original
        // Ver detalle siempre primero. Responder solo en las Enviadas y si el usuario puede responder (informe 2.3):
        // una Atendida no se modifica y el Superadministrador solo consulta, así que no se muestra.
        const responder = puedeResponder && orientacion.estado === "ENVIADA"
        return (
          <AccionesFila
            etiqueta={`Acciones de la orientación sobre ${orientacion.tema}`}
            acciones={[
              {
                id: "ver",
                label: "Ver detalle",
                icon: <EyeIcon />,
                onSelect: () => onVer(orientacion),
              },
              ...(responder
                ? [
                    {
                      id: "responder",
                      label: "Responder",
                      icon: <ChatTextIcon />,
                      onSelect: () => onResponder(orientacion),
                    },
                  ]
                : []),
            ]}
          />
        )
      },
    },
  ]
  return columns
}
