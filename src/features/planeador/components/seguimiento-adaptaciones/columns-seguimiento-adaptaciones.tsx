"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { Badge } from "@/components/ui/badge"
import { ClipboardAddIcon, ClockCounterClockwiseIcon, PencilIcon } from "@/components/ui/icons"
import { formatDate } from "@/features/academic-management/commons/utils/fechas"
import type { SeguimientoAdaptacion } from "@/features/planeador/api/types/seguimiento-adaptaciones"
import {
  colorAplicacion,
  registradoPorTexto,
  resumenAdaptacion,
  textoAplicacion,
} from "@/features/planeador/lib/seguimiento-adaptaciones"

interface SeguimientoColumnsOptions {
  /** Coordinador o rector: consulta el historial, pero no registra ni corrige. */
  soloLectura: boolean
  onRegistrar: (fila: SeguimientoAdaptacion) => void
  onCorregir: (fila: SeguimientoAdaptacion) => void
  onHistorial: (fila: SeguimientoAdaptacion) => void
}

const SIN_DATO = "—"

export function createSeguimientoColumns({
  soloLectura,
  onRegistrar,
  onCorregir,
  onHistorial,
}: SeguimientoColumnsOptions): ColumnDef<SeguimientoAdaptacion>[] {
  return [
    {
      id: "adaptacion",
      accessorFn: (f) => f.tipo,
      enableSorting: false,
      meta: { label: "Adaptación" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Adaptación" />,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 whitespace-normal [overflow-wrap:anywhere]">
          <span className="font-semibold">{row.original.tipo}</span>
          {row.original.descripcion && (
            <span className="text-muted-foreground text-xs">{row.original.descripcion}</span>
          )}
        </div>
      ),
    },
    {
      id: "estudiante",
      accessorFn: (f) => f.estudiante,
      enableSorting: false,
      meta: { label: "Estudiante" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estudiante" />,
      cell: ({ row }) => <span className="font-medium whitespace-normal">{row.original.estudiante}</span>,
    },
    {
      id: "aplicacion",
      accessorFn: (f) => textoAplicacion(f),
      enableSorting: false,
      meta: { label: "Aplicación" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Aplicación" />,
      cell: ({ row }) => (
        <Badge variant="soft" color={colorAplicacion(row.original.aplicacionCodigo)}>
          {textoAplicacion(row.original)}
        </Badge>
      ),
    },
    {
      id: "fecha",
      accessorFn: (f) => formatDate(f.fechaAplicacion) || SIN_DATO,
      enableSorting: false,
      meta: { label: "Fecha del registro" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha del registro" />,
    },
    {
      id: "resultado",
      accessorFn: (f) => f.observacion ?? SIN_DATO,
      enableSorting: false,
      meta: { label: "Resultado observado o motivo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Resultado observado o motivo" />,
      cell: ({ row }) => (
        <span title={row.original.observacion ?? undefined} className="block max-w-80 truncate">
          {row.original.observacion || SIN_DATO}
        </span>
      ),
    },
    {
      id: "registradoPor",
      accessorFn: (f) => registradoPorTexto(f) || SIN_DATO,
      enableSorting: false,
      meta: { label: "Registrado por" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Registrado por" />,
      cell: ({ row }) => (
        <span className="whitespace-normal">{registradoPorTexto(row.original) || SIN_DATO}</span>
      ),
    },
    {
      id: "actions",
      size: anchoAccionesFila(2),
      enableHiding: false,
      enableSorting: false,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <AccionesSeguimiento
          fila={row.original}
          soloLectura={soloLectura}
          onRegistrar={onRegistrar}
          onCorregir={onCorregir}
          onHistorial={onHistorial}
        />
      ),
    },
  ]
}

function AccionesSeguimiento({
  fila,
  soloLectura,
  onRegistrar,
  onCorregir,
  onHistorial,
}: { fila: SeguimientoAdaptacion } & SeguimientoColumnsOptions) {
  const registrada = fila.aplicacionCodigo != null
  const acciones: AccionFila[] = registrada
    ? [
        { id: "corregir", label: "Corregir", icon: <PencilIcon />, disabled: soloLectura || !fila.puedeCorregir, onSelect: () => onCorregir(fila) },
        {
          id: "historial",
          label: "Ver historial",
          icon: <ClockCounterClockwiseIcon />,
          onSelect: () => onHistorial(fila),
        },
      ]
    : [
        {
          id: "registrar",
          label: "Registrar aplicación",
          icon: <ClipboardAddIcon />,
          disabled: soloLectura || !fila.puedeRegistrar,
          onSelect: () => onRegistrar(fila),
        },
      ]
  return <AccionesFila etiqueta={`Opciones de ${resumenAdaptacion(fila)}`} acciones={acciones} />
}
