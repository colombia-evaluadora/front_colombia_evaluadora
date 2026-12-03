"use no memo"

import { useState, type ReactNode } from "react"
import type { SortingState } from "@tanstack/react-table"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { NoticeOutlet } from "@/components/notice/notice-context"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { establishmentsRoute } from "@/router"

import { useHerramientasExternasQuery } from "@/features/establishment/institution/api/query/use-herramientas-externas"
import type { HerramientaExterna } from "@/features/establishment/institution/api/types/herramienta-externa"
import { SelectorEstablecimiento } from "@/features/establishment/institution/components/selector-establecimiento"
import {
  configuradaPorTexto,
  createHerramientasColumns,
} from "@/features/establishment/institution/components/herramientas/columns-herramientas"
import { DialogProveedor } from "@/features/establishment/institution/components/herramientas/dialog-proveedor"
import { DialogQuitarProveedor } from "@/features/establishment/institution/components/herramientas/dialog-quitar-proveedor"
import type { AccesoPestana } from "@/features/establishment/institution/hooks/use-acceso-pestana"

interface HerramientasTabProps {
  /** Título y pestañas de la vista: los pone la página. */
  encabezado: ReactNode
  acceso: AccesoPestana
}

const TEXTO_ORDEN: Record<string, (h: HerramientaExterna) => string> = {
  herramienta: (h) => h.herramienta,
  proveedor: (h) => h.proveedor ?? "",
  dominios: (h) => h.dominios.join(", "),
  configuradaPor: configuradaPorTexto,
}

/** Tres filas: se ordenan aquí, sin ir al backend. Sin orden, el de la Lista de Valores. */
function ordenar(filas: HerramientaExterna[], sorting: SortingState) {
  const criterio = sorting[0]
  const texto = criterio ? TEXTO_ORDEN[criterio.id] : undefined
  if (!criterio || !texto) return filas
  const signo = criterio.desc ? -1 : 1
  return [...filas].sort(
    (a, b) => signo * texto(a).localeCompare(texto(b), "es", { sensitivity: "base" }),
  )
}

/**
 * Pestaña Herramientas externas (E.1.HER.1; informe, 2.5 y Regla 118): el proveedor que abren los docentes en
 * cada herramienta externa de los espacios académicos. Tres filas fijas, sin búsqueda, filtros, paginador ni
 * exportación. Sin proveedor, la herramienta no se ofrece a los docentes.
 */
export function HerramientasTab({ encabezado, acceso }: HerramientasTabProps) {
  const search = establishmentsRoute.useSearch()
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()
  const [configurando, setConfigurando] = useState<HerramientaExterna | null>(null)
  const [quitando, setQuitando] = useState<HerramientaExterna | null>(null)

  // El Superadministrador consulta eligiendo el establecimiento; los demás ven el suyo.
  const establecimientoId = acceso.esSuperAdmin ? search.ee : undefined
  const falteElegir = acceso.esSuperAdmin && establecimientoId == null
  const { data, isPending, isError, error, refetch } = useHerramientasExternasQuery(
    establecimientoId,
    !falteElegir,
  )

  const columns = createHerramientasColumns({
    onConfigurar: setConfigurando,
    onModificar: setConfigurando,
    onQuitar: setQuitando,
    puedeConfigurar: acceso.puedeCrear,
    puedeModificar: acceso.puedeEditar,
    puedeQuitar: acceso.puedeEliminar,
  })

  const { table } = useDataTable({
    columns,
    data: falteElegir ? [] : ordenar(data ?? [], sorting),
    pageCount: 1,
    getRowId: (row) => String(row.herramientaId),
    pageIndex,
    pageSize,
    goToPage,
    setPageSize,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "table-herramientas-externas-column-visibility",
  })

  return (
    <TableScreen>
      <TableScreenHeader>
        {encabezado}
        {acceso.esSuperAdmin ? (
          <TableScreenToolbar>
            <SelectorEstablecimiento id="herramientas-establecimiento" />
          </TableScreenToolbar>
        ) : null}
      </TableScreenHeader>

      <TableScreenBody>
        {/* Sin barra (solo la lleva el selector del Superadministrador) los avisos van sobre la tabla. */}
        {acceso.esSuperAdmin ? null : <NoticeOutlet prioritario />}
        <DataTable
          table={table}
          isPending={!falteElegir && isPending}
          isError={!falteElegir && isError}
          onRetry={refetch}
          emptyMessage={
            falteElegir
              ? "Elija un establecimiento para consultar sus herramientas externas."
              : "No hay herramientas externas definidas."
          }
          errorMessage={error ? getErrorMessage(error) : undefined}
        />
        {/* Sin paginador (son tres filas): el menú de columnas queda solo, al pie a la derecha. */}
        {data && !falteElegir ? (
          <div className="flex justify-end">
            <DataTableViewOptions table={table} />
          </div>
        ) : null}
      </TableScreenBody>

      <DialogProveedor
        herramienta={configurando}
        establecimientoId={establecimientoId}
        onClose={() => setConfigurando(null)}
      />
      <DialogQuitarProveedor herramienta={quitando} onClose={() => setQuitando(null)} />
    </TableScreen>
  )
}
