import type { ColumnDef } from "@tanstack/react-table"

import { DataTableColumnHeader } from "@/components/data-table"
import { Badge } from "@/components/ui/badge"
import { GearIcon, PencilIcon, RemoveCircleOutlineIcon } from "@/components/ui/icons"

import { AccionesFila } from "@/features/gestion-estudiantil/commons/components/acciones-fila"
import { anchoAccionesFila } from "@/features/gestion-estudiantil/commons/utils/acciones-fila"
import type { HerramientaExterna } from "@/features/establishment/institution/api/types/herramienta-externa"
import { fechaConfiguracion } from "@/features/establishment/institution/utils/herramientas-externas"

interface ColumnsOptions {
  onConfigurar: (h: HerramientaExterna) => void
  onModificar: (h: HerramientaExterna) => void
  onQuitar: (h: HerramientaExterna) => void
  /** Crear, Editar y Eliminar en el menú HERRAMIENTAS_EXTERNAS. */
  puedeConfigurar: boolean
  puedeModificar: boolean
  puedeQuitar: boolean
}

const textoLargo = "whitespace-normal [overflow-wrap:anywhere]"

/** Texto de Configurada por: «Nombre · 04/05/2027», o vacío si está Sin configurar. */
export const configuradaPorTexto = (h: HerramientaExterna) =>
  h.configuracionId == null
    ? ""
    : `${h.configuradaPor ?? "—"} · ${fechaConfiguracion(h.configuradoAt)}`

/**
 * Columnas de Herramientas externas (E.1.HER.1). Tres filas fijas: se ordenan en el navegador. Las acciones
 * (Configurar, Modificar y Quitar proveedor) van como iconos en el hover de la fila, deshabilitadas cuando no
 * aplican (CLAUDE.md §13), en lugar del botón en la fila y el menú ⁞ del prototipo.
 */
export function createHerramientasColumns({
  onConfigurar,
  onModificar,
  onQuitar,
  puedeConfigurar,
  puedeModificar,
  puedeQuitar,
}: ColumnsOptions) {
  const columns: ColumnDef<HerramientaExterna>[] = [
    {
      accessorKey: "herramienta",
      id: "herramienta",
      meta: { label: "Herramienta" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Herramienta" />,
    },
    {
      accessorFn: (h) => h.proveedor ?? "",
      id: "proveedor",
      meta: { label: "Proveedor" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Proveedor" />,
      cell: ({ row }) => <span className={textoLargo}>{row.original.proveedor ?? "—"}</span>,
    },
    {
      accessorFn: (h) => h.dominios.join(", "),
      id: "dominios",
      meta: { label: "Dominios" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Dominios" />,
      cell: ({ row }) => (
        <span className={textoLargo}>
          {row.original.dominios.length > 0 ? row.original.dominios.join(", ") : "—"}
        </span>
      ),
    },
    {
      accessorFn: (h) => (h.configuracionId == null ? "Sin configurar" : "Configurada"),
      id: "estado",
      meta: { label: "Estado" },
      enableSorting: false,
      header: "Estado",
      cell: ({ row }) =>
        row.original.configuracionId == null ? (
          <Badge variant="soft" color="neutral">
            Sin configurar
          </Badge>
        ) : (
          <Badge variant="soft" color="success">
            Configurada
          </Badge>
        ),
    },
    {
      accessorFn: configuradaPorTexto,
      id: "configuradaPor",
      meta: { label: "Configurada por" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Configurada por" />,
      cell: ({ row }) => (
        <span className={textoLargo}>{configuradaPorTexto(row.original) || "—"}</span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(3),
      cell: ({ row }) => {
        const h = row.original
        const configurada = h.configuracionId != null
        // El Superadministrador solo consulta: todo deshabilitado. Una fila Sin configurar solo se configura;
        // una Configurada se modifica o se quita.
        return (
          <AccionesFila
            etiqueta={`Acciones de ${h.herramienta}`}
            acciones={[
              {
                id: "configurar",
                label: "Configurar proveedor",
                icon: <GearIcon />,
                onSelect: () => onConfigurar(h),
                disabled: !puedeConfigurar || configurada,
              },
              {
                id: "modificar",
                label: "Modificar proveedor",
                icon: <PencilIcon />,
                onSelect: () => onModificar(h),
                disabled: !puedeModificar || !configurada,
              },
              {
                id: "quitar",
                label: "Quitar proveedor",
                icon: <RemoveCircleOutlineIcon />,
                onSelect: () => onQuitar(h),
                disabled: !puedeQuitar || !configurada,
                destructiva: true,
              },
            ]}
          />
        )
      },
    },
  ]
  return columns
}
