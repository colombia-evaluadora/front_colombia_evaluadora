"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { PencilIcon, PowerIcon, StarFillIcon, TrashIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import type { PaginatedResult } from "@/lib/response-envelope"

import type { ModeloPlantilla } from "@/features/configuracion-reportes/api/types-plantillas"
import { EstadoPlantillaBadge } from "@/features/configuracion-reportes/components/estado-plantilla-badge"
import type { PermisosPlantillas } from "@/features/configuracion-reportes/components/tabla-plantillas"

const ACCIONES_POR_FILA = 3
const MOTIVO_PREDETERMINADO = "Es el modelo predeterminado: marque otro antes de inactivarlo o eliminarlo."
const MOTIVO_EN_USO = "Eliminar solo si ningún establecimiento lo usa; mientras tanto se inactiva."

/** Modelos gráficos (R.2.MOD.1 y 2): la estrella marca el predeterminado de cada documento. El back no los ordena por columna. */
export function TablaModelos({
  datos,
  isPending,
  error,
  onRetry,
  hayFiltros,
  permisos,
  onModificar,
  onCambiarEstado,
  onEliminar,
}: {
  datos: PaginatedResult<ModeloPlantilla> | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
  hayFiltros: boolean
  permisos: PermisosPlantillas
  onModificar: (m: ModeloPlantilla) => void
  onCambiarEstado: (m: ModeloPlantilla) => void
  onEliminar: (m: ModeloPlantilla) => void
}) {
  const paginacion = useTablePagination()

  const accionesDe = (m: ModeloPlantilla): AccionFila[] => {
    const activo = m.estado === "ACTIVO"
    const noInactivable = activo && !m.puedeInactivar
    return [
      { id: "modificar", label: "Modificar", icon: <PencilIcon />, disabled: !permisos.puedeEditar, onSelect: () => onModificar(m) },
      {
        id: "estado",
        label: activo ? "Inactivar" : "Activar",
        icon: <PowerIcon />,
        destructiva: activo,
        disabled: noInactivable || !permisos.puedeEditar,
        motivo: noInactivable ? MOTIVO_PREDETERMINADO : null,
        onSelect: () => onCambiarEstado(m),
      },
      {
        id: "eliminar",
        label: "Eliminar",
        icon: <TrashIcon />,
        destructiva: true,
        disabled: !m.puedeEliminar || !permisos.puedeEliminar,
        motivo: m.puedeEliminar ? null : m.enUso > 0 ? MOTIVO_EN_USO : MOTIVO_PREDETERMINADO,
        onSelect: () => onEliminar(m),
      },
    ]
  }

  const columnas: ColumnDef<ModeloPlantilla>[] = [
    { id: "documento", accessorKey: "documento", header: "Documento", meta: { label: "Documento" }, enableSorting: false },
    {
      id: "nombre",
      accessorKey: "nombre",
      header: "Modelo",
      meta: { label: "Modelo", tarjeta: "titulo" },
      enableSorting: false,
      cell: ({ row }) => <span className="font-semibold whitespace-normal [overflow-wrap:anywhere]">{row.original.nombre}</span>,
    },
    {
      id: "predeterminado",
      accessorFn: (m) => (m.predeterminado ? "Sí" : "No"),
      header: () => <span className="block text-center">Predeterminado</span>,
      meta: { label: "Predeterminado" },
      enableSorting: false,
      cell: ({ row }) =>
        row.original.predeterminado ? <StarFillIcon aria-label="Predeterminado" className="mx-auto size-5 text-primary" /> : <span className="sr-only">No</span>,
    },
    {
      id: "enUso",
      accessorKey: "enUso",
      header: () => <span className="block text-center">En uso</span>,
      meta: { label: "En uso" },
      enableSorting: false,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.enUso.toLocaleString("es-CO")}</span>,
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado",
      meta: { label: "Estado" },
      enableSorting: false,
      cell: ({ row }) => <EstadoPlantillaBadge estado={row.original.estado} />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(ACCIONES_POR_FILA),
      cell: ({ row }) => <AccionesFila etiqueta={`Acciones del modelo ${row.original.nombre}`} acciones={accionesDe(row.original)} />,
    },
  ]

  const { table } = useDataTable({
    ...paginacion,
    columns: columnas,
    data: datos?.rows ?? [],
    pageCount: datos?.pageCount ?? 1,
    getRowId: (m) => String(m.id),
    columnVisibilityStorageKey: "configuracion-reportes-modelos-column-visibility",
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
        emptyMessage={hayFiltros ? "No hay modelos para los filtros aplicados." : "Aún no hay modelos gráficos. Use Nuevo modelo para cargar el primero."}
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
        unidad="modelos"
        viewOptions={<DataTableViewOptions table={table} />}
      />
    </>
  )
}
