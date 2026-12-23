"use no memo"

import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { TableScreenBody } from "@/components/layout/table-screen"
import { Pagination } from "@/components/pagination"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { EyeIcon, GearIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { toPageCount } from "@/lib/pagination"

import { useAvisosQuery } from "@/features/configuracion-reportes/api/query/use-avisos-query"
import type { AvisoCorreo } from "@/features/configuracion-reportes/api/types-plantillas"
import { CabeceraPlantillas } from "@/features/configuracion-reportes/components/cabecera-plantillas"
import { DialogVistaPreviaAviso } from "@/features/configuracion-reportes/components/dialog-vista-previa-aviso"
import { usePlantillasFiltros } from "@/features/configuracion-reportes/hooks/use-plantillas-filtros"
import { ordenarAvisos } from "@/features/configuracion-reportes/lib/avisos"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"

/** Pestaña Avisos por correo (R.2.AVI.1): los ocho avisos de la Evaluación del Desempeño; la lista es fija. */
export function PlantillasAvisos() {
  const navigate = useNavigate()
  const { search, filtrar, elegirPestana } = usePlantillasFiltros()
  const paginacion = useTablePagination()
  const { pageIndex, pageSize } = paginacion
  const [vistaPrevia, setVistaPrevia] = useState<AvisoCorreo | null>(null)
  const params = { buscar: search.buscar ?? "", destinatario: search.destinatario ?? "" }
  const q = useAvisosQuery(params)
  // Los destinatarios no tienen endpoint: salen de la lista completa, que sin filtros es la misma consulta.
  const todos = useAvisosQuery({ buscar: "", destinatario: "" })
  const destinatarios = [...new Set((todos.data ?? []).map((a) => a.destinatario))]
  const avisos = ordenarAvisos(q.data ?? [], search.sortBy, search.sortDir === "desc")
  const pageCount = toPageCount(avisos.length, pageSize)

  const columnas: ColumnDef<AvisoCorreo>[] = [
    {
      id: "nombre",
      accessorKey: "nombre",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Aviso" />,
      meta: { label: "Aviso" },
      cell: ({ row }) => <span className="font-semibold">{row.original.nombre}</span>,
    },
    {
      id: "destinatario",
      accessorKey: "destinatario",
      header: ({ column }) => <DataTableColumnHeader column={column} title="Destinatario" />,
      meta: { label: "Destinatario" },
      cell: ({ row }) => <span className="whitespace-normal">{row.original.destinatario}</span>,
    },
    {
      id: "asunto",
      accessorKey: "asunto",
      header: ({ column }) => (
        <TituloConAyuda titulo="Asunto" ayuda="Lo que va entre corchetes se reemplaza con el dato de cada aviso al enviarlo.">
          <DataTableColumnHeader column={column} title="Asunto" />
        </TituloConAyuda>
      ),
      meta: { label: "Asunto" },
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.asunto}</span>,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(2),
      cell: ({ row }) => {
        const a = row.original
        return (
          <AccionesFila
            etiqueta={`Acciones del aviso ${a.nombre}`}
            acciones={[
              {
                id: "configurar",
                label: "Configurar",
                icon: <GearIcon />,
                onSelect: () => void navigate({ to: paths.app.configuracionReportesAvisoConfigurar.getHref(a.id), search: { nombre: a.nombre } }),
              },
              { id: "vista-previa", label: "Vista previa", icon: <EyeIcon />, onSelect: () => setVistaPrevia(a) },
            ]}
          />
        )
      },
    },
  ]

  const { table } = useDataTable({
    ...paginacion,
    columns: columnas,
    data: avisos.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize),
    pageCount,
    getRowId: (a) => String(a.id),
    columnVisibilityStorageKey: "configuracion-reportes-avisos-column-visibility",
  })

  return (
    <>
      <CabeceraPlantillas pestana="AVISOS" onPestana={elegirPestana}>
        <BuscadorFiltros
          id="avisos-buscar"
          label="Buscar por aviso o asunto"
          buscar={params.buscar}
          filtros={[{ clave: "destinatario", label: "Destinatario", opciones: destinatarios.map((d) => ({ value: d, label: d })) }]}
          valores={{ destinatario: params.destinatario }}
          onCambiar={filtrar}
        />
      </CabeceraPlantillas>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={q.isPending}
          isError={q.isError}
          onRetry={() => void q.refetch()}
          errorMessage={q.error ? getErrorMessage(q.error) : undefined}
          emptyMessage="No hay avisos para los filtros aplicados."
        />
        <Pagination
          pageIndex={pageIndex}
          pageCount={pageCount}
          canPrev={pageIndex > 0}
          canNext={pageIndex < pageCount - 1}
          onPageChange={paginacion.goToPage}
          totalCount={avisos.length}
          pageSize={pageSize}
          onPageSizeChange={paginacion.setPageSize}
          unidad="avisos"
          viewOptions={<DataTableViewOptions table={table} />}
        />
      </TableScreenBody>
      {vistaPrevia && <DialogVistaPreviaAviso aviso={vistaPrevia} onClose={() => setVistaPrevia(null)} />}
    </>
  )
}
