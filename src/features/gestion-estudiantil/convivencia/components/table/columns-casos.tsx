import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"

import { COLOR_ESTADO, esFinal, fechaHechosTexto } from "@/features/gestion-estudiantil/convivencia/api/ui-mappings"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import type { CasoRow } from "@/features/gestion-estudiantil/convivencia/api/types"
import { banderasDe, banderasRestringidas } from "@/features/gestion-estudiantil/convivencia/utils/access"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import { ACCIONES_CASO, MenuAccionesCaso, type AccionCaso } from "@/features/gestion-estudiantil/convivencia/components/menu-acciones-caso"
import type { MapaOrden } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"

/** Columnas que el backend ordena (`BODY.ORDEN`): id de columna → clave de ORDEN. */
export const ORDEN_CASOS: MapaOrden = {
  fecha_hechos: "fecha_hechos",
  fecha_conocimiento: "fecha_conocimiento",
  tipo: "tipo",
  manifestacion: "manifestacion",
  estudiantes: "estudiantes",
  gestor: "gestor",
  estado: "estado",
}

interface ColumnasOpciones {
  puedeCitar: boolean
  puedeCrearCompromiso: boolean
  onAccion: (caso: CasoRow, accion: AccionCaso) => void
}

const restringido = (r: CasoRow) => r.confidencial && !r.acceso_completo

/** Columnas del listado de casos (G.2.CAS.LIS.1). */
export function buildColumnsCasos({ puedeCitar, puedeCrearCompromiso, onAccion }: ColumnasOpciones): ColumnDef<CasoRow>[] {
  return [
    {
      id: "fecha_hechos",
      accessorKey: "fecha_hechos",
      enableSorting: false,
      enableHiding: false,
      meta: { label: "Fecha de los hechos" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha de los hechos" />,
      cell: ({ row }) => {
        if (restringido(row.original)) return "—"
        const { fecha, hora } = fechaHechosTexto(row.original)
        return (
          <span className="flex flex-col gap-0.5">
            <span className="font-medium">{fecha}</span>
            {hora && <span className="text-xs text-muted-foreground">{hora}</span>}
          </span>
        )
      },
    },
    {
      id: "fecha_conocimiento",
      accessorKey: "fecha_conocimiento",
      enableSorting: false,
      meta: { label: "Fecha de conocimiento" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha de conocimiento" />,
      cell: ({ row }) => formatFecha(row.original.fecha_conocimiento),
    },
    {
      id: "tipo",
      accessorKey: "tipo_nombre",
      enableSorting: false,
      meta: { label: "Tipo" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo" />,
      cell: ({ row }) => (
        <span className="flex flex-col gap-0.5">
          <span>{row.original.tipo_nombre}</span>
          <span className="text-xs text-muted-foreground">Caso {row.original.numero}</span>
        </span>
      ),
    },
    {
      id: "manifestacion",
      accessorKey: "manifestacion_nombre",
      enableSorting: false,
      meta: { label: "Manifestación" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Manifestación" />,
      cell: ({ row }) => <span className="whitespace-normal">{row.original.manifestacion_nombre ?? "—"}</span>,
    },
    {
      id: "estudiantes",
      accessorKey: "estudiantes",
      enableSorting: false,
      meta: { label: "Estudiantes" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estudiantes" />,
      cell: ({ row }) => row.original.estudiantes ?? "—",
    },
    {
      id: "gestor",
      accessorKey: "gestor_nombre",
      enableSorting: false,
      meta: { label: "Gestor" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Gestor" />,
      cell: ({ row }) =>
        restringido(row.original) ? (
          "—"
        ) : row.original.fk_tfuncionario_gestor ? (
          row.original.gestor_nombre
        ) : (
          <Badge variant="soft" color="warning">
            Sin gestor
          </Badge>
        ),
    },
    {
      id: "estado",
      accessorKey: "estado_nombre",
      enableSorting: false,
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => (
        <span className="flex flex-col items-start gap-1">
          <Badge variant="soft" color={COLOR_ESTADO[row.original.estado_codigo] ?? "muted"}>
            {row.original.estado_nombre}
          </Badge>
          {row.original.seguimiento_vencido && (
            <Badge variant="soft" color="destructive">
              Vencido
            </Badge>
          )}
        </span>
      ),
    },
    {
      id: "pasos",
      accessorKey: "pasos_pendientes",
      enableSorting: false,
      meta: { label: "Pasos pendientes" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Pasos pendientes" />,
      cell: ({ row }) => {
        // Un caso Cerrado o Anulado ya no tiene pasos por hacer, aunque le falten.
        const n = esFinal(row.original.estado_codigo) ? 0 : (row.original.pasos_pendientes ?? 0)
        return n > 0 ? `${n} ${n === 1 ? "pendiente" : "pendientes"}` : "—"
      },
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(ACCIONES_CASO),
      cell: ({ row }) => (
        <MenuAccionesCaso
          caso={{
            numero: row.original.numero,
            estado_codigo: row.original.estado_codigo,
            sinGestor: !row.original.fk_tfuncionario_gestor,
            banderas: restringido(row.original) ? banderasRestringidas(row.original) : banderasDe(row.original),
            afectadosPendientesSiuce: row.original.afectados_pendientes_siuce,
          }}
          puedeCitar={puedeCitar && !restringido(row.original)}
          puedeCrearCompromiso={puedeCrearCompromiso && !restringido(row.original)}
          onAccion={(accion) => onAccion(row.original, accion)}
        />
      ),
    },
  ]
}
