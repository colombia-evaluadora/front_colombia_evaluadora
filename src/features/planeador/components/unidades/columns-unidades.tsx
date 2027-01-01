"use no memo"

import { formaCalculoConRotulo } from "@/features/planeador/lib/metodo-calculo-info"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { EyeIcon, PencilIcon, TrashIcon } from "@/components/ui/icons"
import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"

interface UnidadColumnsOptions {
  /** Rótulo de la columna de área ("Asignatura"/"Dimensión"), del backend. */
  rotuloArea: string
  /** Rótulo plural de la ejecución ("Actividades"/"Experiencias"), del backend. */
  rotuloEjecucionPlural: string
  onVer: (unidad: UnidadTematica) => void
  onModificar: (unidad: UnidadTematica) => void
  onEliminar: (unidad: UnidadTematica) => void
  /** Solo lectura (LIS.5): la fila solo ofrece «Ver detalle». */
  soloLectura: boolean
}

/** Qué habilita cada acción: la bandera del backend; sin ella (mock), la regla vieja por autoría. */
export function accionesUnidad(unidad: UnidadTematica, soloLectura: boolean) {
  const propia = unidad.esPropia !== false
  return {
    modificar: !soloLectura && (unidad.puedeModificar ?? propia),
    eliminar: !soloLectura && ((unidad.puedeEliminar ?? propia) || (unidad.puedeCeder ?? false)),
  }
}

/** Propietario: «Usted» si es propia, si no el nombre del docente dueño. */
/** §4: al docente se le cuentan las suyas (Regla 25); quien solo consulta ve el total. */
export function actividadesDe(unidad: UnidadTematica, soloLectura: boolean): number {
  const total = unidad.totalActividades ?? unidad.actividades.length
  return soloLectura ? total : (unidad.totalActividadesPropias ?? total)
}

export function propietarioDe(unidad: UnidadTematica): string {
  if (unidad.esPropia) return "Usted"
  return unidad.docenteNombre?.trim() || "—"
}

export function createUnidadColumns({
  rotuloArea,
  rotuloEjecucionPlural,
  onVer,
  onModificar,
  onEliminar,
  soloLectura,
}: UnidadColumnsOptions): ColumnDef<UnidadTematica>[] {
  return [
    {
      id: "nombre",
      accessorFn: (u) => u.nombre,
      enableSorting: false,
      meta: { label: "Nombre" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Nombre" />,
      cell: ({ row }) => (
        <span title={row.original.nombre} className="block font-medium whitespace-normal [overflow-wrap:anywhere]">
          {row.original.nombre}
        </span>
      ),
    },
    {
      id: "grado",
      accessorFn: (u) => u.grado,
      enableSorting: false,
      meta: { label: "Grado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Grado" />,
    },
    {
      id: "area",
      accessorFn: (u) => u.asignatura,
      enableSorting: false,
      meta: { label: rotuloArea },
      header: ({ column }) => <DataTableColumnHeader column={column} title={rotuloArea} />,
    },
    {
      id: "calculo",
      accessorFn: (u) => u.calculoDefinitiva ?? "",
      enableSorting: false,
      meta: { label: "Forma de cálculo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Forma de cálculo" />,
      cell: ({ row }) =>
        formaCalculoConRotulo(row.original.calculoDefinitiva, row.original.rotuloEjecucion ?? "Actividad") ?? "—",
    },
    {
      id: "actividades",
      accessorFn: (u) => actividadesDe(u, soloLectura),
      enableSorting: false,
      meta: { label: rotuloEjecucionPlural, className: "text-center" },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={rotuloEjecucionPlural} className="justify-center" />
      ),
      cell: ({ row }) => (
        <span className="block text-center tabular-nums">
          {actividadesDe(row.original, soloLectura)}
        </span>
      ),
    },
    {
      id: "propietario",
      accessorFn: (u) => propietarioDe(u),
      enableSorting: false,
      meta: { label: "Propietario" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Propietario" />,
    },
    {
      id: "actions",
      size: anchoAccionesFila(3),
      enableHiding: false,
      enableSorting: false,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <AccionesUnidad
          unidad={row.original}
          soloLectura={soloLectura}
          onVer={onVer}
          onModificar={onModificar}
          onEliminar={onEliminar}
        />
      ),
    },
  ]
}

export function motivoNoEliminarUnidad(unidad: UnidadTematica): string {
  return unidad.esPropia === false
    ? "Solo su propietario puede eliminarla."
    : "No se puede eliminar: tiene resultados registrados, que se conservan por normativa de conservación de datos."
}

function AccionesUnidad({
  unidad,
  soloLectura,
  onVer,
  onModificar,
  onEliminar,
}: {
  unidad: UnidadTematica
  soloLectura: boolean
  onVer: (unidad: UnidadTematica) => void
  onModificar: (unidad: UnidadTematica) => void
  onEliminar: (unidad: UnidadTematica) => void
}) {
  const { modificar, eliminar } = accionesUnidad(unidad, soloLectura)
  const ver: AccionFila = { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => onVer(unidad) }
  if (soloLectura) return <AccionesFila etiqueta={`Opciones de ${unidad.nombre}`} acciones={[ver]} />
  const acciones: AccionFila[] = [
    ver,
    {
      id: "modificar",
      label: "Modificar",
      icon: <PencilIcon />,
      disabled: !modificar,
      motivo: modificar ? null : "Solo su propietario puede modificarla.",
      onSelect: () => onModificar(unidad),
    },
    {
      id: "eliminar",
      label: "Eliminar",
      icon: <TrashIcon />,
      destructiva: true,
      disabled: !eliminar,
      motivo: eliminar ? null : motivoNoEliminarUnidad(unidad),
      onSelect: () => onEliminar(unidad),
    },
  ]
  return <AccionesFila etiqueta={`Opciones de ${unidad.nombre}`} acciones={acciones} />
}
