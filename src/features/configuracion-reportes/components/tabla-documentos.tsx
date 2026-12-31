"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { ArrowCounterClockwiseIcon, EyeIcon, GearIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"
import type { PaginatedResult } from "@/lib/response-envelope"

import type { DocumentoResumen, OrdenDocumento } from "@/features/configuracion-reportes/api/types"
import { EstadoDocumentoBadge } from "@/features/configuracion-reportes/components/estado-documento-badge"
import { fechaDocumento } from "@/features/configuracion-reportes/lib/formato"

const ACCIONES_POR_FILA = 3

/** Columna de la tabla → `ORDEN` del back. */
const ORDEN_POR_COLUMNA: Record<string, OrdenDocumento> = {
  nombre: "DOCUMENTO",
  modulo: "MODULO",
  estado: "ESTADO",
  ultimaModificacion: "ULTIMA_MODIFICACION",
}

/** Por qué no se puede restablecer: ya usa la base, o quien consulta no escribe (Superadministrador). */
const motivoSinRestablecer = (d: DocumentoResumen) =>
  d.restablecible ? "Solo quien configura los documentos del establecimiento puede restablecerlos." : "El documento ya usa la plantilla base."

/**
 * Tabla de Documentos (R.1.LIS.1): Documento, Módulo, Estado y Última modificación. Acciones por fila (LIS.2):
 * Configurar, Vista previa y Restablecer a la base, que solo se habilita en un documento Ajustado.
 */
export function TablaDocumentos({
  datos,
  isPending,
  isError,
  error,
  onRetry,
  page,
  pageSize,
  onPage,
  onPageSize,
  orden,
  desc,
  onOrdenar,
  hayFiltros,
  onConfigurar,
  onVistaPrevia,
  onRestablecer,
}: {
  datos: PaginatedResult<DocumentoResumen> | undefined
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  page: number
  pageSize: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  orden: OrdenDocumento | undefined
  desc: boolean | undefined
  onOrdenar: (orden: OrdenDocumento | undefined, desc: boolean) => void
  hayFiltros: boolean
  onConfigurar: (d: DocumentoResumen) => void
  onVistaPrevia: (d: DocumentoResumen) => void
  onRestablecer: (d: DocumentoResumen) => void
}) {
  const columnas: ColumnDef<DocumentoResumen>[] = [
    {
      id: "nombre",
      accessorKey: "nombre",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Documento" />,
      meta: { label: "Documento" },
      cell: ({ row }) => <span className="font-semibold whitespace-normal [overflow-wrap:anywhere]">{row.original.nombre}</span>,
    },
    {
      id: "modulo",
      accessorKey: "modulo",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Módulo" />,
      meta: { label: "Módulo" },
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      meta: { label: "Estado" },
      cell: ({ row }) => <EstadoDocumentoBadge estado={row.original.estado} />,
    },
    {
      id: "ultimaModificacion",
      accessorFn: (d) => fechaDocumento(d.ultimaModificacion),
      header: ({ column }) => <DataTableColumnHeader column={column} title="Última modificación" />,
      meta: { label: "Última modificación" },
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(ACCIONES_POR_FILA),
      cell: ({ row }) => {
        const d = row.original
        const acciones: AccionFila[] = [
          {
            id: "configurar",
            label: "Configurar",
            icon: <GearIcon />,
            onSelect: () => onConfigurar(d),
          },
          {
            id: "vista-previa",
            label: "Vista previa",
            icon: <EyeIcon />,
            onSelect: () => onVistaPrevia(d),
          },
          {
            id: "restablecer",
            label: "Restablecer a la base",
            icon: <ArrowCounterClockwiseIcon />,
            disabled: !d.puedeRestablecer,
            motivo: d.puedeRestablecer ? null : motivoSinRestablecer(d),
            onSelect: () => onRestablecer(d),
          },
        ]
        return <AccionesFila etiqueta={`Acciones del documento ${d.nombre}`} acciones={acciones} />
      },
    },
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: datos?.rows ?? [],
    pageCount: datos?.pageCount ?? 1,
    getRowId: (d) => String(d.id),
    pageIndex: page,
    pageSize,
    goToPage: onPage,
    setPageSize: onPageSize,
    sorting: Object.entries(ORDEN_POR_COLUMNA)
      .filter(([, o]) => o === orden)
      .map(([id]) => ({ id, desc: Boolean(desc) })),
    setSorting: (s) => onOrdenar(ORDEN_POR_COLUMNA[s[0]?.id ?? ""], Boolean(s[0]?.desc)),
    columnVisibilityStorageKey: "configuracion-reportes-documentos-column-visibility",
  })

  return (
    <>
      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={onRetry}
        errorMessage={error ? getErrorMessage(error) : undefined}
        emptyMessage={hayFiltros ? "No hay documentos para los filtros aplicados." : "No hay documentos configurables."}
      />
      <Pagination
        pageIndex={page}
        pageCount={datos?.pageCount ?? 1}
        canPrev={page > 0}
        canNext={page < (datos?.pageCount ?? 1) - 1}
        onPageChange={onPage}
        totalCount={datos?.totalCount ?? 0}
        pageSize={pageSize}
        onPageSizeChange={onPageSize}
        unidad="documentos"
        viewOptions={<DataTableViewOptions table={table} />}
      />
    </>
  )
}
