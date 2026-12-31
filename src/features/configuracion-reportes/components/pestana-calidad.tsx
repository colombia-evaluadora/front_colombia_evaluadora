"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila, type AccionFila } from "@/components/acciones-fila"
import { DataTable } from "@/components/data-table"
import { TableScreenActions, TableScreenBody } from "@/components/layout/table-screen"
import { Button } from "@/components/ui/button"
import { CheckIcon, CopyIcon, EyeIcon, TrashIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

import { useVersionesCalidadQuery } from "@/features/configuracion-reportes/api/query/use-parametros-calidad-query"
import type { VersionCalidad } from "@/features/configuracion-reportes/api/types-calidad"
import { CabeceraReportesExternos } from "@/features/configuracion-reportes/components/cabecera-reportes-externos"
import { DialogosCalidad, type AccionCalidad } from "@/features/configuracion-reportes/components/dialogos-calidad"
import { EditorCalidad } from "@/features/configuracion-reportes/components/editor-calidad"
import { EstadoReporteBadge } from "@/features/configuracion-reportes/components/estado-reporte-badge"
import { useReportesExternosFiltros } from "@/features/configuracion-reportes/hooks/use-reportes-externos-filtros"
import { fechaDocumento } from "@/features/configuracion-reportes/lib/formato"

const ACCIONES_POR_FILA = 3

/** El back no da la causa en la fila (`puede_eliminar`): un motivo general, sin inventar una regla. */
const MOTIVO_NO_ELIMINABLE = "Esta versión no se puede eliminar."
const MOTIVO_HAY_BORRADOR = "Ya hay una versión en Borrador."
const MOTIVO_SIN_PERMISO = "No tiene permiso para crear versiones."

/** Pestaña «Parámetros de calidad» (R.3.CAL.1 a 3): las versiones y, abajo, el detalle de la elegida. */
export function PestanaCalidad() {
  const permiso = useMenuPermission("CONFIG_REPORTES_EXTERNOS")
  const { search, elegirPestana, elegirVersion } = useReportesExternosFiltros()
  const q = useVersionesCalidadQuery()
  const [accion, setAccion] = useState<AccionCalidad | null>(null)
  const versiones = q.data ?? []
  const hayBorrador = versiones.some((v) => v.estado === "BORRADOR")
  const sinNuevaVersion = !permiso.puedeCrear ? MOTIVO_SIN_PERMISO : hayBorrador ? MOTIVO_HAY_BORRADOR : null

  const accionesDe = (v: VersionCalidad): AccionFila[] => {
    const ver: AccionFila = { id: "ver", label: "Ver detalle", icon: <EyeIcon />, onSelect: () => elegirVersion(v.id) }
    if (v.estado === "BORRADOR") {
      return [
        ver,
        { id: "activar", label: "Activar", icon: <CheckIcon />, disabled: !v.puedeActivar, onSelect: () => setAccion({ tipo: "activar", version: v }) },
        {
          id: "eliminar",
          label: "Eliminar",
          icon: <TrashIcon />,
          destructiva: true,
          disabled: !v.puedeEliminar,
          motivo: v.puedeEliminar ? null : MOTIVO_NO_ELIMINABLE,
          onSelect: () => setAccion({ tipo: "eliminar", version: v }),
        },
      ]
    }
    if (v.estado === "ACTIVO") {
      return [
        ver,
        {
          id: "nueva-version",
          label: "Nueva versión",
          icon: <CopyIcon />,
          disabled: !v.puedeNuevaVersion,
          motivo: v.puedeNuevaVersion ? null : MOTIVO_HAY_BORRADOR,
          onSelect: () => setAccion({ tipo: "nueva-version" }),
        },
      ]
    }
    return [ver]
  }

  const columnas: ColumnDef<VersionCalidad>[] = [
    { id: "version", accessorKey: "version", header: "Versión", meta: { label: "Versión" }, enableSorting: false },
    {
      id: "vigenteDesde",
      accessorFn: (v) => fechaDocumento(v.vigenteDesde),
      header: "Vigente desde",
      meta: { label: "Vigente desde" },
      enableSorting: false,
    },
    {
      id: "cortes",
      accessorKey: "cortes",
      header: () => <span className="block text-center">Cortes</span>,
      meta: { label: "Cortes" },
      enableSorting: false,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.cortes}</span>,
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado",
      meta: { label: "Estado" },
      enableSorting: false,
      cell: ({ row }) => <EstadoReporteBadge estado={row.original.estado} />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(ACCIONES_POR_FILA),
      cell: ({ row }) => <AccionesFila etiqueta={`Acciones de la versión ${row.original.version}`} acciones={accionesDe(row.original)} />,
    },
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: versiones,
    pageCount: 1,
    getRowId: (v) => String(v.id),
    pageIndex: 0,
    pageSize: 100,
    goToPage: () => {},
    setPageSize: () => {},
    sorting: [],
    setSorting: () => {},
  })

  const botonNuevaVersion = (
    <Button size="sm" disabled={Boolean(sinNuevaVersion)} onClick={() => setAccion({ tipo: "nueva-version" })}>
      <CopyIcon data-icon="inline-start" />
      Nueva versión
    </Button>
  )

  return (
    <>
      <CabeceraReportesExternos pestana="CALIDAD" onPestana={elegirPestana}>
        <TableScreenActions>
          {sinNuevaVersion ? (
            <Tooltip>
              <TooltipTrigger render={<span tabIndex={0} className="inline-flex" />}>{botonNuevaVersion}</TooltipTrigger>
              <TooltipContent>{sinNuevaVersion}</TooltipContent>
            </Tooltip>
          ) : (
            botonNuevaVersion
          )}
        </TableScreenActions>
      </CabeceraReportesExternos>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={q.isPending}
          isError={q.isError}
          onRetry={() => void q.refetch()}
          errorMessage={q.error ? getErrorMessage(q.error) : undefined}
          isRowMuted={(row) => row.original.estado === "INACTIVO"}
          emptyMessage="No hay versiones de parámetros de calidad. Cree la primera con Nueva versión."
        />
        {search.version != null && versiones.some((v) => v.id === search.version) && (
          <div className="mt-6 border-t border-border pt-6">
            <EditorCalidad id={search.version} onCerrar={() => void elegirVersion(undefined)} />
          </div>
        )}
      </TableScreenBody>
      {accion && (
        <DialogosCalidad
          accion={accion}
          versiones={versiones}
          onClose={() => setAccion(null)}
          onCreada={elegirVersion}
          onEliminada={(id) => search.version === id && void elegirVersion(undefined)}
        />
      )}
    </>
  )
}
