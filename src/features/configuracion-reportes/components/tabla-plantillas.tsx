"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Badge } from "@/components/ui/badge"
import { GearIcon, PowerIcon, TrashIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import type { PaginatedResult } from "@/lib/response-envelope"

import { etiquetaModulo } from "@/features/configuracion-reportes/api/types"
import { ETIQUETA_ORIGEN_PLANTILLA, type PlantillaResumen } from "@/features/configuracion-reportes/api/types-plantillas"
import { EstadoPlantillaBadge } from "@/features/configuracion-reportes/components/estado-plantilla-badge"

const ACCIONES_POR_FILA = 3
const AYUDA_AJUSTA = "Las pestañas que cada establecimiento puede ajustar; se eligen en Niveles. Un documento que no está Activo muestra su estado."

function Ajusta({ plantilla }: { plantilla: PlantillaResumen }) {
  if (plantilla.estado !== "ACTIVO") return <EstadoPlantillaBadge estado={plantilla.estado} />
  if (plantilla.niveles.length === 0) {
    return (
      <Badge variant="soft" color="neutral">
        {plantilla.firmasFijas ? "Ninguna: firmas fijas" : "Ninguna"}
      </Badge>
    )
  }
  return (
    <span className="flex flex-wrap gap-1">
      {plantilla.niveles.map((n) => (
        <Badge key={n} variant="outline" color="neutral" className="text-xs font-medium tracking-normal">
          {n}
        </Badge>
      ))}
    </span>
  )
}

export interface PermisosPlantillas {
  puedeEditar: boolean
  puedeEliminar: boolean
}

/**
 * Documentos de la plantilla base (R.2.DOC.1, 2 y CRE.1). Todos se configuran; los creados, además, se activan o inactivan y se
 * eliminan si nunca se generaron (lo dice el back por fila).
 */
export function TablaPlantillas({
  datos,
  isPending,
  error,
  onRetry,
  hayFiltros,
  permisos,
  onConfigurar,
  onCambiarEstado,
  onEliminar,
}: {
  datos: PaginatedResult<PlantillaResumen> | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
  hayFiltros: boolean
  permisos: PermisosPlantillas
  onConfigurar: (p: PlantillaResumen) => void
  onCambiarEstado: (p: PlantillaResumen) => void
  onEliminar: (p: PlantillaResumen) => void
}) {
  const paginacion = useTablePagination()

  const accionesDe = (p: PlantillaResumen): AccionFila[] => {
    const configurar: AccionFila = { id: "configurar", label: "Configurar", icon: <GearIcon />, onSelect: () => onConfigurar(p) }
    if (p.origen !== "CREADO") return [configurar]
    return [
      configurar,
      {
        id: "estado",
        label: p.puedeActivar ? "Activar" : "Inactivar",
        icon: <PowerIcon />,
        disabled: !permisos.puedeEditar,
        onSelect: () => onCambiarEstado(p),
      },
      {
        id: "eliminar",
        label: "Eliminar",
        icon: <TrashIcon />,
        destructiva: true,
        disabled: !p.puedeEliminar || !permisos.puedeEliminar,
        motivo: p.puedeEliminar ? null : "Ya se generó: no se elimina, se inactiva.",
        onSelect: () => onEliminar(p),
      },
    ]
  }

  const columnas: ColumnDef<PlantillaResumen>[] = [
    {
      id: "nombre",
      accessorKey: "nombre",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Documento" />,
      meta: { label: "Documento" },
      cell: ({ row }) => <span className="font-semibold whitespace-normal [overflow-wrap:anywhere]">{row.original.nombre}</span>,
    },
    {
      id: "modulo",
      accessorFn: (p) => etiquetaModulo(p.modulo),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Módulo" />,
      meta: { label: "Módulo" },
    },
    {
      id: "origen",
      accessorFn: (p) => ETIQUETA_ORIGEN_PLANTILLA[p.origen],
      header: ({ column }) => <DataTableColumnHeader column={column} title="Origen" />,
      meta: { label: "Origen" },
      cell: ({ row }) => (
        <Badge variant="soft" color={row.original.origen === "CREADO" ? "info" : "neutral"}>
          {ETIQUETA_ORIGEN_PLANTILLA[row.original.origen]}
        </Badge>
      ),
    },
    {
      id: "niveles",
      accessorFn: (p) => p.niveles.join(", "),
      header: () => <TituloConAyuda titulo="Ajusta el establecimiento" ayuda={AYUDA_AJUSTA} />,
      meta: { label: "Ajusta el establecimiento" },
      enableSorting: false,
      cell: ({ row }) => <Ajusta plantilla={row.original} />,
    },
    {
      id: "ajustadoEn",
      accessorKey: "ajustadoEn",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Ajustado en" className="justify-center" />,
      meta: { label: "Ajustado en" },
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.ajustadoEn.toLocaleString("es-CO")} estab.</span>,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(ACCIONES_POR_FILA),
      cell: ({ row }) => <AccionesFila etiqueta={`Acciones del documento ${row.original.nombre}`} acciones={accionesDe(row.original)} />,
    },
  ]

  const { table } = useDataTable({
    ...paginacion,
    columns: columnas,
    data: datos?.rows ?? [],
    pageCount: datos?.pageCount ?? 1,
    getRowId: (p) => String(p.id),
    columnVisibilityStorageKey: "configuracion-reportes-plantillas-column-visibility",
  })

  return (
    <>
      <DataTable
        table={table}
        isPending={isPending}
        isError={Boolean(error)}
        onRetry={onRetry}
        isRowMuted={(row) => row.original.estado === "INACTIVO"}
        errorMessage={error ? getErrorMessage(error) : undefined}
        emptyMessage={hayFiltros ? "No hay documentos para los filtros aplicados." : "No hay documentos en la plantilla base."}
      />
      <Pagination
        pageIndex={paginacion.pageIndex}
        pageCount={datos?.pageCount ?? 1}
        canPrev={paginacion.pageIndex > 0}
        canNext={paginacion.pageIndex < (datos?.pageCount ?? 1) - 1}
        onPageChange={paginacion.goToPage}
        totalCount={datos?.totalCount ?? 0}
        pageSize={paginacion.pageSize}
        onPageSizeChange={paginacion.setPageSize}
        unidad="documentos"
        viewOptions={<DataTableViewOptions table={table} />}
      />
    </>
  )
}
