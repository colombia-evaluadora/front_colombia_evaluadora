import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"

import { columnaOrden } from "@/features/gestion-estudiantil/commons/components/encabezado-orden"
import type { MapaOrden } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import { abreviarPersona, formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import type { ActividadRow } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/types"
import { ESTADO_ACTIVIDAD_COLOR } from "@/features/gestion-estudiantil/actividades-extracurriculares/api/ui-mappings"
import {
  ACCIONES_ACTIVIDAD,
  MenuAccionesActividad,
  type AccionActividad,
} from "@/features/gestion-estudiantil/actividades-extracurriculares/components/menu-acciones-actividad"

interface ColumnasOpciones {
  onAccion: (fila: ActividadRow, accion: AccionActividad) => void
}

// Todas las columnas (menos Acciones) llevan accessorKey/accessorFn y `meta.label`: así «Columnas visibles» las lista.
/** Columnas que el backend ordena (`QUERY.ORDEN`/`BODY.ORDEN`): id de columna → valor de ORDEN. */
export const ORDEN_ACTIVIDADES: MapaOrden = {
  nombre: "nombre",
  tipo: "tipo",
  responsable: "responsable",
  fechas: "fecha_inicio",
  estado: "estado",
}

const columna = (id: string, titulo: string) => columnaOrden<ActividadRow>(ORDEN_ACTIVIDADES, id, titulo)

/** Columnas del listado (G.5.ACT.LIS): Nombre · Tipo · Responsable · Grados · Inscritos · Fechas · Estado; Sede y Jornada ocultas. */
export function buildColumnsActividades({ onAccion }: ColumnasOpciones): ColumnDef<ActividadRow>[] {
  return [
    {
      ...columna("nombre", "Nombre"),
      accessorKey: "nombre",
    },
    { ...columna("tipo", "Tipo"), accessorKey: "tipo_nombre" },
    { ...columna("responsable", "Responsable"), accessorFn: (f) => abreviarPersona(f.responsable_nombre) },
    { ...columna("grados", "Grados"), accessorFn: (f) => f.grados_texto ?? "" },
    {
      // Columna de números: encabezado y celdas centrados (CLAUDE.md §13).
      ...columna("inscritos", "Inscritos"),
      header: () => <div className="text-center text-sm font-medium">Inscritos</div>,
      accessorFn: (f) => (f.cupo != null ? `${f.inscritos} de ${f.cupo}` : String(f.inscritos)),
      cell: ({ getValue }) => <span className="block text-center tabular-nums">{getValue<string>()}</span>,
    },
    {
      ...columna("fechas", "Fechas"),
      accessorFn: (f) => `${formatFecha(f.fecha_inicio)} a ${formatFecha(f.fecha_fin)}`,
    },
    {
      ...columna("estado", "Estado"),
      accessorFn: (f) => (f.esta_activa ? "Activa" : "Inactiva"),
      cell: ({ row }) => (
        <Badge variant="soft" color={ESTADO_ACTIVIDAD_COLOR[row.original.esta_activa ? "ACTIVA" : "INACTIVA"]}>
          {row.original.esta_activa ? "Activa" : "Inactiva"}
        </Badge>
      ),
    },
    { ...columna("sede", "Sede"), accessorKey: "sede_nombre" },
    { ...columna("jornada", "Jornada"), accessorKey: "jornada_nombre" },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(ACCIONES_ACTIVIDAD),
      cell: ({ row }) => (
        <MenuAccionesActividad fila={row.original} onAccion={(accion) => onAccion(row.original, accion)} />
      ),
    },
  ]
}
