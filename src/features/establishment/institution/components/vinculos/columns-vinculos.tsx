import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { CheckCircleIcon, EyeIcon, PencilIcon, XCircleIcon } from "@/components/ui/icons"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import type { VinculoParticipacion } from "@/features/establishment/institution/api/types/vinculo"
import { EstadoVinculoBadge } from "@/features/establishment/institution/components/vinculos/estado-vinculo-badge"
import { documentoVinculo } from "@/features/establishment/institution/utils/vinculos"

interface ColumnsOptions {
  onVer: (vinculo: VinculoParticipacion) => void
  onModificar: (vinculo: VinculoParticipacion) => void
  onVerificar: (vinculo: VinculoParticipacion) => void
  onRechazar: (vinculo: VinculoParticipacion) => void
  puedeGuardar: boolean
}

const textoLargo = "whitespace-normal [overflow-wrap:anywhere]"

/**
 * Columnas de Vínculos de participación (E.1.VIN.1). Los ids de las ordenables son los que acepta el backend
 * en `SORTING.ID`; Estado no se ordena. Acciones: Ver detalle, Modificar, Verificar y Rechazar (sin Eliminar).
 */
export function createVinculosColumns({
  onVer,
  onModificar,
  onVerificar,
  onRechazar,
  puedeGuardar,
}: ColumnsOptions) {
  const columns: ColumnDef<VinculoParticipacion>[] = [
    {
      accessorKey: "persona",
      id: "persona",
      meta: { label: "Persona" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Persona" />,
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className={textoLargo}>{row.original.persona}</span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {documentoVinculo(row.original.tipoDocumento, row.original.documento)}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "tipo",
      id: "tipo",
      meta: { label: "Tipo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo" />,
    },
    {
      accessorKey: "condicion",
      id: "condicion",
      meta: { label: "Condición acreditada" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Condición acreditada" />
      ),
      cell: ({ row }) => <span className={textoLargo}>{row.original.condicion}</span>,
    },
    {
      accessorKey: "alcance",
      id: "alcance",
      meta: { label: "Alcance" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Alcance" />,
      cell: ({ row }) => <span className={textoLargo}>{row.original.alcance}</span>,
    },
    {
      accessorKey: "estado",
      id: "estado",
      meta: { label: "Estado" },
      enableSorting: false,
      header: "Estado",
      cell: ({ row }) => <EstadoVinculoBadge estado={row.original.estado} />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(4),
      cell: ({ row }) => {
        const v = row.original
        // Ver detalle siempre primero. Las demás siempre visibles y deshabilitadas si no aplican: el
        // Superadministrador solo consulta y no se verifica ni rechaza dos veces lo mismo. Que no sea el
        // propio vínculo (Regla 111) lo comprueba el backend.
        return (
          <AccionesFila
            etiqueta={`Acciones del vínculo de ${v.persona}`}
            acciones={[
              { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => onVer(v) },
              {
                id: "modificar",
                label: "Modificar",
                icon: <PencilIcon />,
                onSelect: () => onModificar(v),
                disabled: !puedeGuardar,
              },
              {
                id: "verificar",
                label: "Verificar",
                icon: <CheckCircleIcon />,
                onSelect: () => onVerificar(v),
                disabled: !puedeGuardar || v.estado === "VERIFICADO",
              },
              {
                id: "rechazar",
                label: "Rechazar",
                icon: <XCircleIcon />,
                onSelect: () => onRechazar(v),
                destructiva: true,
                disabled: !puedeGuardar || v.estado === "RECHAZADO",
              },
            ]}
          />
        )
      },
    },
  ]
  return columns
}
