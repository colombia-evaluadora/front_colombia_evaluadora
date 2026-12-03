import { Link } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { CheckCircleIcon, EyeIcon, PaperPlaneTiltIcon, PersonCheckIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import { formatFecha } from "@/features/gestion-estudiantil/commons/utils/formatos"
import type { MapaOrden } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import type { HistoriaRow } from "@/features/gestion-estudiantil/inclusion/historia/api/types"
import { COLOR_ESTADO } from "@/features/gestion-estudiantil/inclusion/piar/utils/piar"
import type { EstadoPiar } from "@/features/gestion-estudiantil/inclusion/piar/api/types"

/** Columnas que el backend ordena (`BODY.ORDEN`). */
export const ORDEN_HISTORIA: MapaOrden = { estudiante: "ESTUDIANTE", grado_grupo: "GRADO", piar: "PIAR", custodia: "CUSTODIA" }

interface Opciones {
  verHistoria: (r: HistoriaRow) => void
  cambiarCustodia: (r: HistoriaRow) => void
  confirmarRecepcion: (r: HistoriaRow) => void
  registrarEntrega: (r: HistoriaRow) => void
}

/** G.4.HIS.1 y HIS.1a: las acciones salen de las banderas `puede_*` del backend, nunca del rol. */
export function buildColumnasHistoria({ verHistoria, cambiarCustodia, confirmarRecepcion, registrarEntrega }: Opciones): ColumnDef<HistoriaRow>[] {
  return [
    {
      id: "estudiante",
      accessorKey: "estudiante_nombre",
      header: "Estudiante",
      cell: ({ row }) => (
        <div className="grid justify-items-start gap-1">
          <Link className="text-primary hover:underline" to={paths.app.historiaDetalle.getHref(row.original.id)}>
            {row.original.estudiante_nombre}
          </Link>
          {row.original.recepcion_pendiente && (
            <Badge variant="soft" color="warning">
              <span>Recepción pendiente</span>
            </Badge>
          )}
        </div>
      ),
    },
    { id: "grado_grupo", accessorKey: "grado_grupo", header: "Grado/Grupo" },
    {
      id: "piar",
      accessorKey: "piar_estado_nombre",
      header: "PIAR",
      cell: ({ row }) =>
        row.original.piar_estado_nombre ? (
          <Badge variant="soft" color={COLOR_ESTADO[row.original.piar_estado_codigo as EstadoPiar] ?? "muted"}>
            <span>{row.original.piar_estado_nombre}</span>
          </Badge>
        ) : (
          "—"
        ),
    },
    {
      id: "faltantes",
      accessorKey: "total_faltantes",
      enableSorting: false,
      header: () => <span className="block text-center">Faltantes</span>,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.total_faltantes}</span>,
      meta: { label: "Faltantes" },
    },
    {
      id: "ultima_actualizacion",
      accessorKey: "ultima_actualizacion",
      enableSorting: false,
      header: "Última actualización",
      cell: ({ row }) => (row.original.ultima_actualizacion ? formatFecha(row.original.ultima_actualizacion) : "—"),
    },
    {
      id: "custodia",
      accessorKey: "custodia_nombre",
      header: "Responsable de custodia",
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.custodia_nombre ?? "—"}</span>,
    },
    {
      id: "actions",
      enableHiding: false,
      enableSorting: false,
      header: () => null,
      size: anchoAccionesFila(4),
      cell: ({ row }) => {
        const r = row.original
        return (
          <AccionesFila
            etiqueta={`Acciones de la historia escolar de ${r.estudiante_nombre}`}
            acciones={[
              { id: "ver", label: "Ver historia", icon: <EyeIcon />, onSelect: () => verHistoria(r) },
              { id: "custodia", label: "Cambiar responsable de custodia", icon: <PersonCheckIcon />, disabled: !r.puede_cambiar_custodia, onSelect: () => cambiarCustodia(r) },
              {
                id: "recepcion",
                label: "Confirmar recepción de la historia escolar",
                icon: <CheckCircleIcon />,
                disabled: !r.puede_confirmar_recepcion,
                onSelect: () => confirmarRecepcion(r),
              },
              {
                id: "entrega",
                label: "Registrar entrega de la historia escolar a la familia",
                icon: <PaperPlaneTiltIcon />,
                disabled: !r.puede_registrar_entrega,
                onSelect: () => registrarEntrega(r),
              },
            ]}
          />
        )
      },
    },
  ]
}
