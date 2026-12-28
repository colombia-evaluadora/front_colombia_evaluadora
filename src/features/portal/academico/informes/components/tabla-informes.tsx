"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { Badge } from "@/components/ui/badge"
import { EyeIcon, FileDownloadOutlinedIcon } from "@/components/ui/icons"
import { getErrorMessage } from "@/lib/api-client"
import { TablaLocal } from "@/features/portal/academico/components/tabla-local"
import type { InformePortal } from "@/features/portal/academico/api/types"
import { ayudaNoDisponible, periodoInforme, tituloInforme } from "@/features/portal/academico/utils/informes"

interface Opciones {
  formativo: boolean
  onVer: (informe: InformePortal) => void
  onDescargar: (informe: InformePortal) => void
}

const columnas = ({ formativo, onVer, onDescargar }: Opciones): ColumnDef<InformePortal>[] => [
  {
    id: "informe",
    accessorFn: (i) => tituloInforme(i),
    header: "Informe",
    enableSorting: false,
    meta: { label: "Informe", tarjeta: "titulo" },
  },
  {
    id: "periodo",
    accessorFn: (i) => periodoInforme(i),
    header: "Período",
    enableSorting: false,
    meta: { label: "Período" },
  },
  {
    id: "estado",
    accessorFn: (i) => (i.disponible ? "Disponible" : "Aún no disponible"),
    header: "Estado",
    enableSorting: false,
    meta: { label: "Estado" },
    cell: ({ row }) => {
      const i = row.original
      return (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="soft" color={i.disponible ? "success" : "neutral"}>
            {i.disponible ? "Disponible" : "Aún no disponible"}
          </Badge>
          {!i.disponible && (
            <span className="text-muted-foreground whitespace-normal text-xs">{ayudaNoDisponible(i, formativo)}</span>
          )}
        </div>
      )
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Acciones</span>,
    enableSorting: false,
    enableHiding: false,
    size: anchoAccionesFila(2),
    cell: ({ row }) => {
      const i = row.original
      return (
        <AccionesFila
          etiqueta={`Acciones de ${tituloInforme(i).toLowerCase()} ${periodoInforme(i)}`}
          acciones={[
            { id: "ver", label: "Ver", icon: <EyeIcon />, onSelect: () => onVer(i), disabled: !i.disponible, motivo: ayudaNoDisponible(i, formativo) },
            {
              id: "descargar",
              label: "Descargar PDF",
              icon: <FileDownloadOutlinedIcon />,
              onSelect: () => onDescargar(i),
              disabled: !i.disponible,
              motivo: ayudaNoDisponible(i, formativo),
            },
          ]}
        />
      )
    },
  },
]

export function TablaInformes({
  informes,
  isPending,
  error,
  onRetry,
  ...opciones
}: Opciones & { informes: InformePortal[]; isPending: boolean; error: Error | null; onRetry: () => void }) {
  return (
    <TablaLocal
      columns={columnas(opciones)}
      data={informes}
      getRowId={(i) => `${i.tipo}-${i.periodoId ?? "final"}`}
      isPending={isPending}
      error={error ? getErrorMessage(error) : undefined}
      onRetry={onRetry}
      emptyMessage={opciones.formativo ? "Aún no hay períodos." : "Aún no hay períodos de evaluación."}
    />
  )
}
