import type { ColumnDef } from "@tanstack/react-table"

import { columnaOrden } from "@/features/gestion-estudiantil/commons/components/encabezado-orden"
import type { MapaOrden } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import type { SesionFila } from "@/features/gestion-estudiantil/convivencia/api/comite-types"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import { BadgeEstadoSesion } from "@/features/gestion-estudiantil/convivencia/components/comite/badge-estado-sesion"
import { BadgeQuorum } from "@/features/gestion-estudiantil/convivencia/components/comite/badge-quorum"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import { ACCIONES_SESION, MenuAccionesSesion, type AccionSesion } from "@/features/gestion-estudiantil/convivencia/components/comite/menu-acciones-sesion"
import { esRealizada, textoAsistentes } from "@/features/gestion-estudiantil/convivencia/utils/comite"

/** Columnas que el backend ordena (`BODY.ORDEN`): id de columna → valor de ORDEN. */
export const ORDEN_SESIONES: MapaOrden = {
  fecha: "fecha",
  tipo: "tipo",
}

interface Opciones {
  /** Modificar, cancelar o registrar una convocatoria: el permiso de gestionar el Comité. */
  puedeGestionar: boolean
  onAccion: (sesion: SesionFila, accion: AccionSesion) => void
}

const SIN_DATO = <span className="text-muted-foreground">—</span>

/** Columnas de «Sesiones» (G.2.COM.SES.1): Fecha, Tipo, Estado, Asistentes, Quórum (solo Realizadas) y Casos. */
export function buildColumnsSesiones({ puedeGestionar, onAccion }: Opciones): ColumnDef<SesionFila>[] {
  return [
    {
      ...columnaOrden<SesionFila>(ORDEN_SESIONES, "fecha", "Fecha"),
      accessorKey: "fecha",
      enableHiding: false,
      cell: ({ row }) => (
        <span className="flex flex-col gap-0.5">
          <span className="font-medium">{formatFecha(row.original.fecha)}</span>
          {row.original.fecha_vencida && <span className="text-xs text-destructive">Fecha vencida</span>}
          {row.original.estado === "CANCELADA" && row.original.motivo_cancelacion && (
            <span className="text-xs whitespace-normal text-muted-foreground [overflow-wrap:anywhere]">{row.original.motivo_cancelacion}</span>
          )}
        </span>
      ),
    },
    {
      ...columnaOrden<SesionFila>(ORDEN_SESIONES, "tipo", "Tipo de sesión"),
      accessorKey: "tipo_nombre",
    },
    {
      ...columnaOrden<SesionFila>(ORDEN_SESIONES, "estado", "Estado"),
      accessorKey: "estado",
      cell: ({ row }) => (
        <span className="inline-flex">
          <BadgeEstadoSesion estado={row.original.estado} nombre={row.original.estado_nombre} />
        </span>
      ),
    },
    {
      ...columnaOrden<SesionFila>(ORDEN_SESIONES, "asistentes", "Asistentes"),
      accessorKey: "asistentes",
      cell: ({ row }) => (esRealizada(row.original) ? textoAsistentes(row.original.asistentes, row.original.integrantes_vigentes) : SIN_DATO),
    },
    {
      ...columnaOrden<SesionFila>(ORDEN_SESIONES, "quorum", "Quórum"),
      accessorKey: "con_quorum",
      cell: ({ row }) =>
        esRealizada(row.original) ? <BadgeQuorum conQuorum={row.original.con_quorum} motivo={row.original.motivo_quorum} /> : SIN_DATO,
    },
    {
      ...columnaOrden<SesionFila>(ORDEN_SESIONES, "casos", "Casos tratados"),
      accessorKey: "casos_tratados",
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(ACCIONES_SESION),
      cell: ({ row }) => (
        <MenuAccionesSesion
          numero={row.original.numero}
          estado={row.original.estado}
          puedeModificar={row.original.puede_modificar_sesion === true}
          puedeGestionar={puedeGestionar}
          onAccion={(accion) => onAccion(row.original, accion)}
        />
      ),
    },
  ]
}
