"use no memo"

import { useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle, TableScreenActions, TableScreenToolbar } from "@/components/layout/table-screen"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckIcon, EyeIcon, FileDownloadOutlinedIcon, PaperclipIcon, SpinnerIcon, XCircleIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { fetchArchivoViewUrl } from "@/lib/files"
import { downloadReport } from "@/lib/report-client"
import { columnasExport, publicarColumnasExport } from "@/lib/columnas-export"
import { coberturaActualizacionDatosRoute } from "@/router"

import { filtrosSolicitudes, MENU_ACTUALIZACION, useSolicitudesQuery } from "@/features/coverage/actualizacion-datos/api/actualizacion"
import type { EstadoSolicitud, SolicitudCorreccion } from "@/features/coverage/actualizacion-datos/api/types"
import {
  DialogAprobarSolicitud,
  DialogDetalleSolicitud,
  DialogRechazarSolicitud,
} from "@/features/coverage/actualizacion-datos/components/dialogs-solicitud"
import { AccionesFila, BotonAccion } from "@/features/coverage/matricula/components/dialogs/acciones/boton-accion"
import { Buscador } from "@/features/coverage/matricula-complementaria/components/buscador"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

const ESTADO: Record<EstadoSolicitud, { label: string; color: "warning" | "success" | "destructive" }> = {
  PENDIENTE: { label: "Pendiente", color: "warning" },
  APROBADA: { label: "Aprobada", color: "success" },
  RECHAZADA: { label: "Rechazada", color: "destructive" },
}

/** dd/mm/aaaa: la fecha completa, como en el resto de tablas. */
const fechaCompleta = (iso: string) => {
  const [a, m, d] = iso.split("-")
  return `${d}/${m}/${a}`
}

type Dialogo = "aprobar" | "rechazar" | "detalle"

function Acciones({ s, onAbrir }: { s: SolicitudCorreccion; onAbrir: (d: Dialogo) => void }) {
  const { puedeEditar } = useMenuPermission(MENU_ACTUALIZACION)
  const { notify } = useNotify()
  const pendiente = s.estado === "PENDIENTE"

  async function verSoporte() {
    if (s.soporteId == null) return
    try {
      const { url } = await fetchArchivoViewUrl(s.soporteId)
      window.open(url, "_blank", "noopener")
    } catch (error) {
      notify(getErrorMessage(error), { variant: "error" })
    }
  }

  return (
    // Íconos con tooltip, «Ver detalle» primero en todas las filas (CLAUDE.md §13).
    <AccionesFila limite={6}>
      <BotonAccion modo="icon" label="Ver detalle" Icon={EyeIcon} onClick={() => onAbrir("detalle")} />
      {pendiente ? (
        <>
          <BotonAccion
            modo="icon"
            label="Ver soporte"
            Icon={PaperclipIcon}
            disabled={s.soporteId == null}
            motivoInactiva="La solicitud no trae soporte"
            onClick={() => void verSoporte()}
          />
          {puedeEditar ? (
            <>
              <BotonAccion modo="icon" label="Aprobar" Icon={CheckIcon} onClick={() => onAbrir("aprobar")} />
              <BotonAccion modo="icon" label="Rechazar" Icon={XCircleIcon} destructivo onClick={() => onAbrir("rechazar")} />
            </>
          ) : null}
        </>
      ) : null}
    </AccionesFila>
  )
}

// Textos completos (sin abreviar); si la tabla no cabe, se parten en varias líneas (CLAUDE.md §13).
const texto = (id: keyof SolicitudCorreccion, title: string): ColumnDef<SolicitudCorreccion> => ({
  id,
  accessorFn: (s) => s[id],
  meta: { label: title },
  header: ({ column }) => <DataTableColumnHeader column={column} title={title} />,
  cell: ({ row }) => {
    // Valor vacío (p. ej. sin segundo nombre) llega null: «—». Texto completo, sin abreviar.
    const v = row.original[id] == null || row.original[id] === "" ? "—" : String(row.original[id])
    return <span className="whitespace-normal [overflow-wrap:anywhere]">{v}</span>
  },
  enableSorting: false,
})

// Columna de la tabla → columnas del reporte (reporting-service). El estado lleva la decisión y su motivo.
const COLUMNAS_EXPORT: Record<string, readonly string[]> = {
  solicitante: ["solicitante"],
  estudiante: ["estudiante"],
  dato: ["dato"],
  valorActual: ["valor_actual"],
  valorSolicitado: ["valor_solicitado"],
  fecha: ["fecha"],
  estado: ["estado", "motivo", "motivo_decision", "decidido_por", "fecha_decision"],
}

function columnas(onAbrir: (s: SolicitudCorreccion, d: Dialogo) => void): ColumnDef<SolicitudCorreccion>[] {
  return [
    texto("solicitante", "Solicitante"),
    texto("estudiante", "Estudiante"),
    { ...texto("dato", "Dato"), enableHiding: false },
    { ...texto("valorActual", "Valor actual"), enableHiding: false },
    { ...texto("valorSolicitado", "Valor solicitado"), enableHiding: false },
    {
      id: "fecha",
      accessorFn: (s) => s.fecha,
      meta: { label: "Fecha" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha" />,
      cell: ({ row }) => <span className="tabular-nums">{fechaCompleta(row.original.fecha)}</span>,
      enableSorting: false,
    },
    {
      id: "estado",
      accessorFn: (s) => s.estado,
      meta: { label: "Estado" },
      header: ({ column }) => <DataTableColumnHeader column={column} title="Estado" />,
      cell: ({ row }) => {
        const e = ESTADO[row.original.estado]
        return (
          <Badge variant="soft" color={e.color} className="text-xs font-medium tracking-normal">
            {e.label}
          </Badge>
        )
      },
      enableSorting: false,
    },
    {
      id: "actions",
      // Hasta 4 íconos de 36 px.
      size: 4 * 36 + 16,
      header: () => <span className="sr-only">Acciones</span>,
      cell: ({ row }) => <Acciones s={row.original} onAbrir={(d) => onAbrir(row.original, d)} />,
      enableHiding: false,
      enableSorting: false,
    },
  ]
}

const ESTADOS_FILTRO = [
  { value: "TODOS", label: "Todos" },
  { value: "PENDIENTE", label: "Pendiente" },
  { value: "APROBADA", label: "Aprobada" },
  { value: "RECHAZADA", label: "Rechazada" },
]

function ExportarExcel() {
  const search = coberturaActualizacionDatosRoute.useSearch()
  const { notify } = useNotify()
  const [pendiente, setPendiente] = useState(false)
  async function exportar() {
    setPendiente(true)
    const r = await downloadReport("actualizacion-datos-solicitudes", {
      format: "excel",
      filters: filtrosSolicitudes(search),
      columns: columnasExport("actualizacion-datos-solicitudes"),
    })
    setPendiente(false)
    if (r.status === "error") notify(r.message, { variant: "error" })
  }
  return (
    <Button type="button" variant="outline" color="neutral" size="sm" disabled={pendiente} onClick={() => void exportar()}>
      {pendiente ? <SpinnerIcon data-icon="inline-start" className="animate-spin" /> : <FileDownloadOutlinedIcon data-icon="inline-start" />}
      Exportar Excel
    </Button>
  )
}

/**
 * Pestaña Solicitudes de corrección (C.6.SOL.1–3; Sección 2.19, Reglas 43 y 69):
 * datos de identidad pedidos desde Mi cuenta. Abre filtrada en Pendiente.
 */
export function SolicitudesTab({ pestanas }: { pestanas: ReactNode }) {
  const search = coberturaActualizacionDatosRoute.useSearch()
  const navigate = coberturaActualizacionDatosRoute.useNavigate()
  const { pageIndex, pageSize, goToPage, setPageSize, sorting, setSorting } = useTablePagination()
  const { data, isPending, isError, error, refetch } = useSolicitudesQuery(search, { pageIndex, pageSize })
  const [abierto, setAbierto] = useState<{ s: SolicitudCorreccion; d: Dialogo } | null>(null)
  const { table } = useDataTable({
    columns: columnas((s, d) => setAbierto({ s, d })),
    data: data?.rows ?? [],
    pageCount: data?.pageCount ?? -1,
    getRowId: (s) => String(s.solicitudId),
    pageIndex,
    pageSize,
    goToPage,
    setPageSize,
    sorting,
    setSorting,
    columnVisibilityStorageKey: "table-actualizacion-solicitudes",
  })
  publicarColumnasExport("actualizacion-datos-solicitudes", table, COLUMNAS_EXPORT)

  const setSearch = (patch: Partial<typeof search>) => navigate({ search: (prev) => ({ ...prev, ...patch, page: 0 }), replace: true })
  const estado = search.estado ?? "PENDIENTE"
  const conFiltro = estado !== "TODOS"
  const cerrar = () => setAbierto(null)

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle>Actualización de datos</TableScreenTitle>
        {pestanas}
        <TableScreenToolbar>
          {/* Filtros escritos en el buscador, como el Observador (CLAUDE.md §13). */}
          <Buscador
            id="solicitudes-buscar"
            placeholder="Buscar por solicitante o estudiante"
            texto={search.q ?? ""}
            filtros={[{ key: "estado", label: "Estado", items: ESTADOS_FILTRO, value: estado }]}
            onBuscar={(v, q) =>
              setSearch({
                q: q || undefined,
                estado: v.estado === "PENDIENTE" ? undefined : ((v.estado || "TODOS") as typeof search.estado),
              })
            }
            onLimpiar={() => setSearch({ estado: "TODOS", q: undefined })}
          />
          {/* Exportar va en la línea del buscador, a la derecha (CLAUDE.md §13), no en el título. */}
          <TableScreenActions>
            <ExportarExcel />
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          errorMessage={error ? getErrorMessage(error) : undefined}
          emptyMessage={
            conFiltro || search.q ? "No hay solicitudes de corrección que coincidan con la búsqueda y los filtros." : "Aún no hay solicitudes de corrección."
          }
        />
        {data ? (
          <Pagination
            viewOptions={<DataTableViewOptions table={table} />}
            pageIndex={pageIndex}
            pageCount={data.pageCount}
            canPrev={pageIndex > 0}
            canNext={pageIndex < data.pageCount - 1}
            onPageChange={goToPage}
            totalCount={data.totalCount}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
          />
        ) : null}
      </TableScreenBody>
      {abierto?.d === "aprobar" ? <DialogAprobarSolicitud solicitud={abierto.s} onClose={cerrar} /> : null}
      {abierto?.d === "rechazar" ? <DialogRechazarSolicitud solicitud={abierto.s} onClose={cerrar} /> : null}
      {abierto?.d === "detalle" ? <DialogDetalleSolicitud solicitud={abierto.s} onClose={cerrar} /> : null}
    </TableScreen>
  )
}
