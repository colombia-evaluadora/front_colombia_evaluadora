"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { Badge } from "@/components/ui/badge"
import {
  CheckSquareOffsetIcon,
  ClipboardCheckIcon,
  CopyIcon,
  EyeIcon,
  FileDownloadOutlinedIcon,
  PencilIcon,
  TrashIcon,
} from "@/components/ui/icons"
import { STATUS_BADGE } from "@/features/planeador/api/ui-mappings"
import type { Actividad } from "@/features/planeador/api/types/actividad"
import { primeraMayuscula } from "@/features/planeador/lib/calendario-niveles"
import { esActividadFormativa } from "@/features/planeador/lib/actividad-formativa"

interface ActividadColumnsOptions {
  rotuloArea: string
  rotuloUnidad: string
  conTipo: boolean
  /** Rótulo de la ejecución en minúscula ("actividad"), para «Tipo de …». */
  rotuloEjecucion: string
  /** Solo lectura (ACT.4/ACT.5): suma «Responsable de enseñanza» y el ⋮ solo ofrece «Ver detalle». */
  soloLectura: boolean
  /** Rótulo de la unidad de esa fila ("Sin unidad temática"/"Sin proyecto pedagógico"). */
  rotuloUnidadDe: (actividad: Actividad) => string
  anioEncabezado: string
  onVer: (actividad: Actividad) => void
  onModificar: (actividad: Actividad) => void
  onReplicar: (actividad: Actividad) => void
  onRegistrar: (actividad: Actividad) => void
  onCalificarMultiple: (actividad: Actividad) => void
  onExportar: (actividad: Actividad) => void
  onEliminar: (actividad: Actividad) => void
}

export function esActividadPreescolar(actividad: Actividad): boolean {
  return actividad.esFormativa === true
}

function fechaCorta(fecha: string): string {
  const [, mes, dia] = fecha.split("-")
  return `${dia}/${mes}`
}

export function createActividadColumns(options: ActividadColumnsOptions): ColumnDef<Actividad>[] {
  const { rotuloArea, rotuloUnidad, conTipo, soloLectura, rotuloUnidadDe, anioEncabezado, onVer } = options
  const tituloNombre = primeraMayuscula(options.rotuloEjecucion)
  const tituloTipo = `Tipo de ${options.rotuloEjecucion}`
  const columnas: ColumnDef<Actividad>[] = [
    {
      id: "nombre",
      accessorFn: (a) => a.nombre,
      enableSorting: false,
      enableHiding: false,
      meta: { label: tituloNombre, className: "min-w-48 whitespace-normal break-words" },
      header: ({ column }) => <DataTableColumnHeader column={column} title={tituloNombre} />,
      cell: ({ row }) => (
        <div className="flex flex-col items-start gap-1">
          <button
            type="button"
            className="text-primary text-left font-medium hover:underline"
            onClick={() => onVer(row.original)}
          >
            {row.original.nombre}
          </button>
          {row.original.replicadaEn && (
            <Badge variant="soft" color="info">
              Replicada en {row.original.replicadaEn}
            </Badge>
          )}
        </div>
      ),
    },
  ]

  if (soloLectura) {
    columnas.push({
      id: "responsable",
      accessorFn: (a) => a.docenteNombre ?? "",
      enableSorting: false,
      meta: { label: "Responsable de enseñanza" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Responsable de enseñanza" />,
      cell: ({ row }) => row.original.docenteNombre || "—",
    })
  }

  columnas.push(
    {
      id: "grupo",
      accessorFn: (a) => a.gradoGrupo ?? [a.grado, a.grupo].filter(Boolean).join(" "),
      enableSorting: false,
      meta: { label: "Grado/Grupo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Grado/Grupo" />,
    },
    {
      id: "area",
      accessorFn: (a) => a.asignatura,
      enableSorting: false,
      meta: { label: rotuloArea },
      header: ({ column }) => <DataTableColumnHeader column={column} title={rotuloArea} />,
    },
    {
      id: "unidad",
      accessorFn: (a) => a.unidad.nombre,
      enableSorting: false,
      meta: { label: rotuloUnidad },
      header: ({ column }) => <DataTableColumnHeader column={column} title={rotuloUnidad} />,
      cell: ({ row }) =>
        row.original.unidad.nombre ? (
          <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.unidad.nombre}</span>
        ) : (
          <Badge variant="soft" color="warning">
            {rotuloUnidadDe(row.original)}
          </Badge>
        ),
    },
  )

  if (conTipo) {
    columnas.push({
      id: "tipo",
      accessorFn: (a) => a.tipoActividadNombre ?? "",
      enableSorting: false,
      meta: { label: tituloTipo },
      header: ({ column }) => <DataTableColumnHeader column={column} title={tituloTipo} />,
      cell: ({ row }) => row.original.tipoActividadNombre || "—",
    })
  }

  columnas.push(
    {
      id: "fechas",
      accessorFn: (a) => `${a.fechaInicio} ${a.fechaCierre}`,
      enableSorting: false,
      meta: { label: "Inicio – cierre", className: "whitespace-nowrap! [&_button]:whitespace-nowrap!" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={`Inicio – cierre${anioEncabezado}`} />
      ),
      cell: ({ row }) => `${fechaCorta(row.original.fechaInicio)} – ${fechaCorta(row.original.fechaCierre)}`,
    },
    {
      id: "recuperacion",
      accessorFn: (a) => (a.esRecuperacion ? (a.modalidadRecuperacion ?? "Sí") : "—"),
      enableSorting: false,
      meta: { label: "Modalidad de recuperación" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Modalidad de recuperación" />,
    },
    {
      id: "registrados",
      accessorFn: (a) => a.evaluados,
      enableSorting: false,
      meta: { label: "Registrados", className: "text-center" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Registrados" className="justify-center" />,
      cell: ({ row }) => (
        <span className="block text-center tabular-nums">
          {row.original.evaluados} de {row.original.totalEstudiantes}
        </span>
      ),
    },
    {
      id: "estado",
      accessorFn: (a) => STATUS_BADGE[a.status].label,
      enableSorting: false,
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => {
        const estado = STATUS_BADGE[row.original.status]
        return (
          <Badge variant={estado.variant} color={estado.color}>
            {estado.label}
          </Badge>
        )
      },
    },
    {
      id: "actions",
      size: anchoAccionesFila(soloLectura ? 1 : 7),
      enableHiding: false,
      enableSorting: false,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => <AccionesActividad actividad={row.original} options={options} />,
    },
  )
  return columnas
}

function AccionesActividad({ actividad, options }: { actividad: Actividad; options: ActividadColumnsOptions }) {
  const etiqueta = `Opciones de ${actividad.nombre}`
  const ver: AccionFila = { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => options.onVer(actividad) }
  if (options.soloLectura) return <AccionesFila etiqueta={etiqueta} acciones={[ver]} />

  const acciones: AccionFila[] = [ver]
  if (actividad.puedeModificar) {
    acciones.push({ id: "modificar", label: "Modificar", icon: <PencilIcon />, onSelect: () => options.onModificar(actividad) })
  }
  if (actividad.puedeReplicar) {
    acciones.push({ id: "replicar", label: "Replicar a otros grupos", icon: <CopyIcon />, onSelect: () => options.onReplicar(actividad) })
  }
  if (actividad.puedeRegistrar) {
    acciones.push({ id: "registrar", label: "Registrar resultados", icon: <CheckSquareOffsetIcon />, onSelect: () => options.onRegistrar(actividad) })
    if (actividad.esEvaluativa && !esActividadFormativa(actividad)) {
      acciones.push({ id: "calificar-multiple", label: "Calificar múltiple", icon: <ClipboardCheckIcon />, onSelect: () => options.onCalificarMultiple(actividad) })
    }
  }
  acciones.push({ id: "exportar", label: "Exportar", icon: <FileDownloadOutlinedIcon />, onSelect: () => options.onExportar(actividad) })
  // Regla 40-b: con un bloqueo se ve deshabilitado y dice por qué; sin permiso o sin autoría, no sale.
  if (actividad.puedeEliminar || (actividad.puedeRegistrar && actividad.motivoNoEliminar)) {
    acciones.push({
      id: "eliminar",
      label: "Eliminar",
      icon: <TrashIcon />,
      destructiva: true,
      disabled: !actividad.puedeEliminar,
      motivo: actividad.motivoNoEliminar,
      onSelect: () => options.onEliminar(actividad),
    })
  }
  return <AccionesFila etiqueta={etiqueta} acciones={acciones} />
}
