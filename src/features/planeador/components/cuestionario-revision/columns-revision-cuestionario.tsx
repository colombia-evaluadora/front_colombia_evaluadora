"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTableColumnHeader } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import type { RevisionCuestionario } from "@/features/planeador/api/types/cuestionario"
import {
  accionesCuestionario,
  type ControlAcciones,
  type RegistroEstudiante,
} from "@/features/planeador/components/cuestionario-revision/acciones-cuestionario"
import { EnlaceArchivo } from "@/features/planeador/components/cuestionario-revision/enlace-archivo"
import { CeldaAprobacion } from "@/features/planeador/components/planilla/celda-aprobacion"
import { etiquetaEstadoResultado } from "@/features/planeador/components/planilla/resultado-estudiante"
import {
  COLOR_PUBLICACION,
  COLOR_REVISION,
  ETIQUETA_PUBLICACION,
  ETIQUETA_REVISION,
  textoResultado,
} from "@/features/planeador/lib/revision-cuestionario"

const ACCIONES_MAXIMAS = 9

export function numeroIntentoMostrado(fila: RevisionCuestionario): number | null {
  if (fila.numeroIntentoSeleccionado != null) return fila.numeroIntentoSeleccionado
  return fila.intentos.length === 1 ? fila.intentos[0].numero : null
}

const intentoSeleccionado = (fila: RevisionCuestionario) => {
  if (fila.esAlternativa) return "Medio alternativo"
  const numero = numeroIntentoMostrado(fila)
  return numero != null ? `Intento ${numero}` : "—"
}

interface Options {
  control: ControlAcciones
  registro: RegistroEstudiante
  conAprobacion: boolean
}

export function createRevisionColumns({ control, registro, conAprobacion }: Options): ColumnDef<RevisionCuestionario>[] {
  const estadoRegistrado = (fila: RevisionCuestionario) => {
    const estado = registro.estudianteDe(fila.pkTactividadEstudiante)?.estadoResultado
    return estado === "NO_PRESENTO" || estado?.startsWith("NO_ASISTIO") ? etiquetaEstadoResultado(estado) : null
  }

  return [
    {
      id: "estudiante",
      accessorFn: (fila) => fila.estudiante,
      enableSorting: false,
      enableHiding: false,
      meta: { label: "Estudiante" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estudiante" />,
      cell: ({ row }) => <span className="font-semibold">{row.original.estudiante}</span>,
    },
    {
      id: "intentos",
      accessorFn: (fila) => `${fila.intentosUsados} de ${fila.intentosPermitidos}`,
      enableSorting: false,
      meta: { label: "Intentos" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Intentos" className="justify-end" />,
      cell: ({ getValue }) => <span className="block text-right tabular-nums">{String(getValue())}</span>,
    },
    {
      id: "intento-seleccionado",
      accessorFn: intentoSeleccionado,
      enableSorting: false,
      meta: { label: "Intento seleccionado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Intento seleccionado" />,
      cell: ({ row, getValue }) => {
        // Regla 111: la evidencia del medio alternativo se abre desde aquí.
        const evidencia = row.original.evidencia
        return (
          <span className="flex flex-col gap-1">
            {String(getValue())}
            {evidencia?.archivos.map((a) => <EnlaceArchivo key={a.pk} pk={a.pk} nombre={a.nombre} />)}
            {evidencia?.enlace && (
              <a href={evidencia.enlace} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline">
                Ver enlace
              </a>
            )}
          </span>
        )
      },
    },
    {
      id: "total",
      accessorFn: (fila) => textoResultado(fila.porcentaje, fila.notaHomologada, fila.valoracion),
      enableSorting: false,
      meta: { label: "Total" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Total" className="justify-end" />,
      cell: ({ row }) => {
        const fila = row.original
        if (fila.porcentaje != null) {
          return <span className="block text-right font-semibold whitespace-nowrap tabular-nums">{textoResultado(fila.porcentaje, fila.notaHomologada, fila.valoracion)}</span>
        }
        const registrado = estadoRegistrado(fila)
        if (registrado) {
          return (
            <span className="flex justify-end">
              <Badge variant="soft" color="neutral">
                {registrado}
              </Badge>
            </span>
          )
        }
        return fila.estadoRevision === "SIN_INTENTOS" ? (
          <span className="text-muted-foreground block text-right">Pendiente de calificar</span>
        ) : (
          <span className="block text-right">—</span>
        )
      },
    },
    {
      id: "revision",
      accessorFn: (fila) => ETIQUETA_REVISION[fila.estadoRevision],
      enableSorting: false,
      meta: { label: "Revisión" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Revisión" />,
      cell: ({ row }) => (
        <Badge variant="soft" color={COLOR_REVISION[row.original.estadoRevision]}>
          {ETIQUETA_REVISION[row.original.estadoRevision]}
        </Badge>
      ),
    },
    {
      id: "publicacion",
      accessorFn: (fila) => ETIQUETA_PUBLICACION[fila.estadoPublicacion],
      enableSorting: false,
      meta: { label: "Publicación" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Publicación" />,
      cell: ({ row }) => (
        <Badge variant="soft" color={COLOR_PUBLICACION[row.original.estadoPublicacion]}>
          {ETIQUETA_PUBLICACION[row.original.estadoPublicacion]}
        </Badge>
      ),
    },
    ...(conAprobacion
      ? [
          {
            id: "aprobacion",
            accessorFn: (fila: RevisionCuestionario) => registro.estudianteDe(fila.pkTactividadEstudiante)?.estadoAprobacion ?? "",
            enableSorting: false,
            meta: { label: "Aprobación" },
            header: ({ column }) => <DataTableColumnHeader column={column} title="Aprobación" />,
            cell: ({ row }) => {
              const estudiante = registro.estudianteDe(row.original.pkTactividadEstudiante)
              return estudiante ? <CeldaAprobacion estudiante={estudiante} /> : <span className="text-muted-foreground">—</span>
            },
          } satisfies ColumnDef<RevisionCuestionario>,
        ]
      : []),
    {
      id: "actions",
      size: anchoAccionesFila(ACCIONES_MAXIMAS),
      enableHiding: false,
      enableSorting: false,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => (
        <AccionesFila
          etiqueta={`Acciones de ${row.original.estudiante}`}
          acciones={accionesCuestionario(control, row.original, registro)}
        />
      ),
    },
  ]
}
