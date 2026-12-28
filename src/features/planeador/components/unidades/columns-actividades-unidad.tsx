"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { DataTableColumnHeader } from "@/components/data-table"
import { EyeIcon, LinkBreakIcon, PencilIcon, TrashIcon } from "@/components/ui/icons"
import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import type { UnidadActividad } from "@/features/planeador/api/types/unidad-tematica"
import { CeldaPonderacion, CeldaPuntaje } from "@/features/planeador/components/unidades/celdas-peso-actividad"
import { pesoLibreSin } from "@/features/planeador/lib/unidad-peso"

/** Qué columna de valor lleva la tabla: la define la forma de cálculo (Preescolar y Promediar, ninguna). */
export type ModoValorActividad = "peso" | "puntaje" | "ninguno"

interface ColumnasActividadesOptions {
  /** Rótulo de la ejecución del backend («Actividad», «Experiencia»). */
  rotulo: string
  modo: ModoValorActividad
  /** Preescolar: sin instrumento de evaluación. */
  esFormativa: boolean
  /** Suma de pesos por grupo (Regla 29): tope de la edición en línea de cada fila. */
  pesos: Map<string, number>
  /** Permisos efectivos del menú; las banderas por fila vienen del backend. */
  puedeEditar: boolean
  puedeEliminar: boolean
  /** Regla 28: pesos en recálculo; peso y puntaje no se editan. */
  soloLectura?: boolean
  onVer: (actividad: UnidadActividad) => void
  onModificar: (actividad: UnidadActividad) => void
  onDesvincular: (actividad: UnidadActividad) => void
  onEliminar: (actividad: UnidadActividad) => void
}

function AccionesActividad({ actividad, options }: { actividad: UnidadActividad; options: ColumnasActividadesOptions }) {
  const acciones: AccionFila[] = [
    { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => options.onVer(actividad) },
    {
      id: "modificar",
      label: "Modificar",
      icon: <PencilIcon />,
      disabled: !options.puedeEditar || Boolean(actividad.motivoNoEditable),
      motivo: actividad.motivoNoEditable ?? null,
      onSelect: () => options.onModificar(actividad),
    },
    {
      id: "desvincular",
      label: "Desvincular",
      icon: <LinkBreakIcon />,
      destructiva: true,
      disabled: !options.puedeEditar || actividad.puedeDesvincular === false,
      // Motivo del backend (R39) cuando existe; la regla no se duplica aquí.
      motivo: actividad.motivoNoDesvincular ?? null,
      onSelect: () => options.onDesvincular(actividad),
    },
    {
      id: "eliminar",
      label: "Eliminar",
      icon: <TrashIcon />,
      destructiva: true,
      disabled: !options.puedeEliminar || actividad.puedeEliminar === false,
      motivo: actividad.motivoNoEliminar ?? null,
      onSelect: () => options.onEliminar(actividad),
    },
  ]
  return <AccionesFila etiqueta={`Opciones de ${actividad.nombre}`} acciones={acciones} />
}

export function createActividadesUnidadColumns(options: ColumnasActividadesOptions): ColumnDef<UnidadActividad>[] {
  const columnaValor: ColumnDef<UnidadActividad>[] =
    options.modo === "peso"
      ? [
          {
            id: "peso",
            accessorFn: (a) => a.ponderacion,
            meta: { label: "Peso" },
            header: ({ column }) => <DataTableColumnHeader column={column} title="Peso" />,
            cell: ({ row }) =>
              row.original.esRefuerzo ? (
                <span className="text-muted-foreground">—</span>
              ) : (
                <CeldaPonderacion
                  actividad={row.original}
                  soloLectura={options.soloLectura}
                  maxDisponible={pesoLibreSin(options.pesos, row.original)}
                />
              ),
          },
        ]
      : options.modo === "puntaje"
        ? [
            {
              id: "puntaje",
              accessorFn: (a) => a.notaMaxima ?? 0,
              meta: { label: "Puntaje" },
              header: ({ column }) => <DataTableColumnHeader column={column} title="Puntaje" />,
              cell: ({ row }) =>
                row.original.esRefuerzo ? <span className="text-muted-foreground">—</span> : <CeldaPuntaje actividad={row.original} soloLectura={options.soloLectura} />,
            },
          ]
        : []

  return [
    {
      id: "nombre",
      accessorFn: (a) => a.nombre,
      meta: { label: options.rotulo },
      header: ({ column }) => <DataTableColumnHeader column={column} title={options.rotulo} />,
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1 whitespace-normal">
          <span className="font-semibold [overflow-wrap:anywhere]">{row.original.nombre}</span>
          {row.original.esRefuerzo && <Badge variant="soft" color="neutral">Refuerzo</Badge>}
        </div>
      ),
    },
    {
      id: "tipo",
      accessorFn: (a) => a.tipo,
      meta: { label: "Tipo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo" />,
      cell: ({ row }) => row.original.tipo,
    },
    ...(options.esFormativa
      ? []
      : [
          {
            id: "instrumento",
            accessorFn: (a) => a.instrumento,
            meta: { label: "Instrumento" },
            header: ({ column }) => <DataTableColumnHeader column={column} title="Instrumento" />,
            cell: ({ row }) => row.original.instrumento,
          } satisfies ColumnDef<UnidadActividad>,
        ]),
    {
      id: "grupo",
      accessorFn: (a) => a.grupo,
      meta: { label: "Grupo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Grupo" />,
      cell: ({ row }) => row.original.grupo,
    },
    ...columnaValor,
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => <AccionesActividad actividad={row.original} options={options} />,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(4),
    },
  ]
}
