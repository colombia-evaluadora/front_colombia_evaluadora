"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila } from "@/components/acciones-fila"
import { Checkbox } from "@/components/ui/checkbox"
import { EyeIcon, InfoIcon, SparkleIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import type { EstudianteFormativo } from "@/features/academic-management/reports/api/types/formativo"
import {
  EstadoObservacionBadge,
  EstadoPeriodoBadge,
} from "@/features/academic-management/reports/components/formativo/estado-observacion-badge"
import { estadoSeleccion } from "@/features/academic-management/reports/utils/agrupar-formativo"
import { fechaCorta } from "@/features/academic-management/reports/utils/fecha-corta"

interface ColumnasFormativoOptions {
  estudiantes: EstudianteFormativo[]
  seleccionados: ReadonlySet<number>
  onToggleEstudiante: (matriculaId: number) => void
  onToggleTodos: () => void
  expandidos: ReadonlySet<number>
  onToggleExpandido: (matriculaId: number) => void
  puedeObservar: boolean
  onGenerar: (estudiante: EstudianteFormativo) => void
}

/** Columnas de la tabla narrativa (LIS.2 / OBS.1): selección, estado del período, evidencias y estado de la observación. */
export function crearColumnasFormativo({
  estudiantes,
  seleccionados,
  onToggleEstudiante,
  onToggleTodos,
  expandidos,
  onToggleExpandido,
  puedeObservar,
  onGenerar,
}: ColumnasFormativoOptions): ColumnDef<EstudianteFormativo>[] {
  const marcados = estudiantes.filter((e) => seleccionados.has(e.matriculaId)).length
  const estado = estadoSeleccion(estudiantes.length, marcados)

  return [
    {
      id: "select",
      header: () => (
        <Checkbox
          aria-label="Seleccionar todos"
          checked={estado === "todos"}
          indeterminate={estado === "parcial"}
          onCheckedChange={onToggleTodos}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label={`Seleccionar ${row.original.nombre}`}
          checked={seleccionados.has(row.original.matriculaId)}
          onCheckedChange={() => onToggleEstudiante(row.original.matriculaId)}
        />
      ),
      enableSorting: false,
      enableHiding: false,
      meta: { className: "w-0" },
    },
    {
      id: "estudiante",
      accessorFn: (e) => e.nombre,
      meta: { label: "Estudiante", className: "min-w-48 whitespace-normal" },
      header: "Estudiante",
      cell: ({ row }) => (
        <span className="flex flex-col">
          <span className="font-medium">{row.original.nombre}</span>
          {row.original.documento && <span className="text-xs text-muted-foreground">{row.original.documento}</span>}
        </span>
      ),
    },
    {
      id: "estadoPeriodo",
      accessorFn: (e) => e.estadoPeriodo,
      meta: { label: "Estado del período" },
      header: "Estado del período",
      cell: ({ row }) => <EstadoPeriodoBadge estado={row.original.estadoPeriodo} />,
    },
    {
      id: "evidencias",
      accessorFn: (e) => e.evidencias,
      meta: { label: "Número de evidencias", className: "text-center" },
      header: () => <span className="block text-center">Número de evidencias</span>,
      cell: ({ row }) =>
        row.original.evidencias > 0 ? (
          <span className="block text-center tabular-nums">{row.original.evidencias}</span>
        ) : (
          <span className="flex items-center justify-center gap-1 tabular-nums">
            0
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    aria-label="Sin evidencias en el período"
                    className="inline-flex rounded-full text-muted-foreground hover:text-foreground"
                  />
                }
              >
                <InfoIcon className="size-4" />
              </TooltipTrigger>
              <TooltipContent>No hay evidencias adjuntas en el período.</TooltipContent>
            </Tooltip>
          </span>
        ),
    },
    {
      id: "ultimaActualizacion",
      accessorFn: (e) => e.ultimaActualizacion,
      meta: { label: "Última actualización", className: "text-center" },
      header: () => <span className="block text-center">Última actualización</span>,
      cell: ({ row }) => (
        <span className="block text-center tabular-nums">{fechaCorta(row.original.ultimaActualizacion) ?? "—"}</span>
      ),
    },
    {
      id: "observacion",
      accessorFn: (e) => e.estadoObservacion,
      meta: { label: "Observación del período" },
      header: "Observación del período",
      cell: ({ row }) => <EstadoObservacionBadge estado={row.original.estadoObservacion} />,
    },
    {
      id: "actions",
      enableHiding: false,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => {
        const estudiante = row.original
        const abierto = expandidos.has(estudiante.matriculaId)
        return (
          <AccionesFila
            etiqueta={`Acciones de ${estudiante.nombre}`}
            acciones={[
              {
                id: "ver",
                label: abierto ? "Ocultar detalle" : "Ver detalle",
                icon: <EyeIcon />,
                onSelect: () => onToggleExpandido(estudiante.matriculaId),
              },
              {
                id: "generar",
                label: "Generar observación del período",
                icon: <SparkleIcon />,
                onSelect: () => onGenerar(estudiante),
                disabled: !puedeObservar,
                motivo: puedeObservar ? null : "Solo el director de grupo con permiso de edición registra la observación.",
              },
            ]}
          />
        )
      },
    },
  ]
}
