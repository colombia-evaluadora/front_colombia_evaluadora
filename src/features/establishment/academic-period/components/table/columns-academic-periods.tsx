import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { ENROLLMENT_MODALITIES } from "@/features/establishment/academic-period/api/schema"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { EyeIcon, PencilIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { DataTableColumnHeader } from "@/components/data-table"

import { ACADEMIC_PERIOD_STATUS_BADGE } from "@/features/establishment/academic-period/api/ui-mappings"
import type {
  AcademicPeriod,
  AcademicPeriodStatus,
} from "@/features/establishment/academic-period/api/types/academic-period"
import { useAcademicPeriodStatusesQuery } from "@/features/establishment/academic-period/api/query/catalogos-lista-valor"
import { PeriodStateDialog } from "@/features/establishment/academic-period/components/period-state-action"
import { PERIOD_STATE_ICON, periodStateKind } from "@/features/establishment/academic-period/utils/period-state"
import { toPeriodRowTitle } from "@/features/establishment/academic-period/utils/period-title"

function StatusCell({ status }: { status: AcademicPeriodStatus }) {
  const { data: statusOptions = [] } = useAcademicPeriodStatusesQuery()
  const label = statusOptions.find((o) => o.key === status)?.label ?? status
  return (
    <Badge {...ACADEMIC_PERIOD_STATUS_BADGE[status]} className="border border-current/30">
      {label}
    </Badge>
  )
}

// E.4.PER.LIS.2: Ver detalle, Modificar y Reabrir o Cerrar según el estado (Regla 16).
// Sin permiso o sin estado que lo admita, deshabilitadas.
function AccionesPeriodo({ period }: { period: AcademicPeriod }) {
  const navigate = useNavigate()
  const { puedeEditar } = useMenuPermission("PERIODOS_ACADEMICOS")
  const [stateOpen, setStateOpen] = useState(false)
  const kind = periodStateKind(period.status, period.reopenedUntil)
  const title = toPeriodRowTitle(period)
  const sinPermiso = puedeEditar ? null : "Su rol no permite modificar períodos académicos."
  return (
    <>
      <AccionesFila
        etiqueta={`Acciones del período ${title}`}
        acciones={[
          {
            id: "ver",
            label: "Ver detalle",
            icon: <EyeIcon />,
            onSelect: () =>
              navigate({ to: paths.app.periodosAcademicosVer.getHref(period.id), search: (prev) => prev }),
          },
          {
            id: "modificar",
            label: "Modificar",
            icon: <PencilIcon />,
            disabled: !puedeEditar,
            motivo: sinPermiso,
            onSelect: () =>
              navigate({ to: paths.app.periodosAcademicosEditar.getHref(period.id), search: (prev) => prev }),
          },
          kind === "reabrir"
            ? {
                id: "reabrir",
                label: "Reabrir",
                icon: <PERIOD_STATE_ICON.reabrir />,
                disabled: !puedeEditar,
                motivo: sinPermiso,
                onSelect: () => setStateOpen(true),
              }
            : {
                id: "cerrar",
                label: "Cerrar",
                icon: <PERIOD_STATE_ICON.cerrar />,
                disabled: !puedeEditar || kind == null,
                motivo: sinPermiso ?? (kind == null ? "Solo se cierra a mano un período reabierto." : null),
                onSelect: () => setStateOpen(true),
              },
        ]}
      />
      {kind != null && (
        <PeriodStateDialog
          kind={kind}
          open={stateOpen}
          onOpenChange={setStateOpen}
          periodId={period.id}
          periodTitle={title}
        />
      )}
    </>
  )
}

function ReservationStatusCell({ enabled }: { enabled: boolean }) {
  // Texto plano: el badge queda para el estado del período (`ESTADOPERIODO`).
  return <span>{enabled ? "Activo" : "Inactivo"}</span>
}


function formatDate(value: string): string {
  const [year, month, day] = value.slice(0, 10).split("-")
  if (!year || !month || !day) return value
  return `${day}/${month}/${year}`
}

export const columns: ColumnDef<AcademicPeriod>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Seleccionar página"
        className="translate-y-0.5"
        checked={table.getIsAllPageRowsSelected()}
        indeterminate={!table.getIsAllPageRowsSelected() && table.getIsSomePageRowsSelected()}
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Seleccionar periodo ${row.original.name}`}
        className="translate-y-0.5"
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
      />
    ),
    enableSorting: false,
    enableHiding: false,
    size: 32,
  },
  {
    id: "sedeName",
    accessorKey: "sedeName",
    meta: { label: "Sede" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Sede" />,
    cell: ({ row }) => (
      <span className="truncate">{row.original.sedeName}</span>
    ),
  },
  {
    id: "schoolYearId",
    accessorKey: "schoolYearId",
    meta: { label: "Año" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Año" className="justify-center" />,
    cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.schoolYearId}</span>,
  },
  {
    id: "jornadaName",
    accessorKey: "jornadaName",
    meta: { label: "Jornada" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Jornada" />,
    cell: ({ row }) => row.original.jornadaName ?? "",
  },
  {
    id: "enrollmentModality",
    accessorKey: "enrollmentModality",
    meta: { label: "Modalidad de matrícula" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Modalidad de matrícula" />,
    cell: ({ row }) => (
      <span>
        {ENROLLMENT_MODALITIES.find((m) => m.value === row.original.enrollmentModality)?.label ?? "—"}
      </span>
    ),
  },
  {
    id: "cycle",
    accessorKey: "cycle",
    meta: { label: "Ciclo", prioridad: "baja" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Ciclo" className="justify-center" />,
    cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.cycle ?? "—"}</span>,
  },
  {
    id: "status",
    accessorKey: "status",
    meta: { label: "Estado" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
    cell: ({ row }) => <StatusCell status={row.getValue<AcademicPeriodStatus>("status")} />,
  },
  {
    // Reserva de cupos (`RESERVA: "S"|"N"`), independiente del `status`.
    id: "reservationEnabled",
    accessorKey: "reservationEnabled",
    meta: { label: "Reserva de cupos" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Reserva de cupos" />,
    cell: ({ row }) => (
      <ReservationStatusCell enabled={row.getValue<boolean>("reservationEnabled")} />
    ),
  },
  {
    id: "startDate",
    accessorKey: "startDate",
    meta: { label: "Fecha inicio" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha inicio" />,
    cell: ({ row }) => <span>{formatDate(row.original.startDate)}</span>,
  },
  {
    id: "endDate",
    accessorKey: "endDate",
    meta: { label: "Fecha finalización" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha finalización" />,
    cell: ({ row }) => <span>{formatDate(row.original.endDate)}</span>,
  },
  {
    id: "enrollmentDeadline",
    accessorKey: "enrollmentDeadline",
    meta: { label: "Fecha límite de matrícula" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha límite de matrícula" />,
    cell: ({ row }) => <span>{formatDate(row.original.enrollmentDeadline)}</span>,
  },
  {
    id: "previousPeriodName",
    accessorKey: "previousPeriodName",
    meta: { label: "Período anterior" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Período anterior" />,
    cell: ({ row }) => <span>{row.original.previousPeriodName ?? "—"}</span>,
  },
  {
    id: "schedule",
    accessorKey: "scheduleStartTime",
    meta: { label: "Horario" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Horario" />,
    cell: ({ row }) => {
      const { scheduleStartTime, scheduleEndTime } = row.original
      return <span>{scheduleStartTime && scheduleEndTime ? `${scheduleStartTime} - ${scheduleEndTime}` : "—"}</span>
    },
  },
  {
    id: "defaultBlocksCount",
    accessorKey: "defaultBlocksCount",
    meta: { label: "Bloques por defecto" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Bloques por defecto" />,
    cell: ({ row }) => <span>{row.original.defaultBlocksCount ?? "—"}</span>,
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Acciones</span>,
    cell: ({ row }) => <AccionesPeriodo period={row.original} />,
    enableSorting: false,
    enableHiding: false,
    size: anchoAccionesFila(3),
  },
]

// Visibles por defecto: Sede, Año, Jornada, Modalidad, Ciclo y Estado; el resto
// se agrega desde la configuración de columnas.
export const defaultColumnVisibility: Record<string, boolean> = {
  reservationEnabled: false,
  startDate: false,
  endDate: false,
  enrollmentDeadline: false,
  previousPeriodName: false,
  schedule: false,
  defaultBlocksCount: false,
}
