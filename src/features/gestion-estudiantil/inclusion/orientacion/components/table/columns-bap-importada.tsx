import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { CheckCircleIcon, ProhibitIcon } from "@/components/ui/icons"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import type { BapImportadaRow } from "@/features/gestion-estudiantil/inclusion/orientacion/api/bap-importada"

interface Opciones {
  puedeEditar: boolean
  esPendiente: (r: BapImportadaRow) => boolean
  esDescartada: (r: BapImportadaRow) => boolean
  onRevisar: (r: BapImportadaRow) => void
  onDescartar: (r: BapImportadaRow) => void
}

export function buildColumnsBapImportada({ puedeEditar, esPendiente, esDescartada, onRevisar, onDescartar }: Opciones): ColumnDef<BapImportadaRow>[] {
  return [
    { id: "fecha", header: "Fecha", enableSorting: false, cell: ({ row }) => formatFecha(row.original.fecha) },
    {
      id: "estudiante",
      accessorKey: "estudiante",
      header: "Estudiante",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1">
          <span>{row.original.estudiante}</span>
          <Badge variant="soft" color="warning">
            <span>BAP reportada · Importada</span>
          </Badge>
        </div>
      ),
    },
    { id: "documento", accessorKey: "documento", header: "Documento", enableSorting: false },
    { id: "grupo", header: "Grado y grupo", enableSorting: false, cell: ({ row }) => `${row.original.grado} ${row.original.grupo}` },
    { id: "sede", accessorKey: "sede", header: "Sede", enableSorting: false },
    { id: "condicion", accessorKey: "condicion", header: "Condición importada", enableSorting: false },
    { id: "estado", accessorKey: "estado_nombre", header: "Revisión", enableSorting: false },
    {
      id: "actions",
      enableHiding: false,
      header: () => null,
      size: anchoAccionesFila(2),
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de la BAP importada de ${row.original.estudiante}`}
          acciones={[
            { id: "revisar", label: "Marcar como revisada", icon: <CheckCircleIcon />, disabled: !puedeEditar || !esPendiente(row.original), onSelect: () => onRevisar(row.original) },
            { id: "descartar", label: "Descartar", icon: <ProhibitIcon />, destructiva: true, disabled: !puedeEditar || esDescartada(row.original), onSelect: () => onDescartar(row.original) },
          ]}
        />
      ),
    },
  ]
}
