"use no memo"

import { useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { useNavigate } from "@tanstack/react-router"
import { format, parseISO } from "date-fns"

import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { DotsThreeVerticalIcon, FileUploadOutlinedIcon } from "@/components/ui/icons"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { coberturaMatriculaImportacionesRoute } from "@/router"

import {
  NOMBRE_TIPO_IMPORTACION,
  useImportacionesQuery,
  type Importacion,
  type SlugImportacion,
  type TipoImportacion,
} from "@/features/coverage/matricula/api/importaciones"
import { DialogImportar } from "@/features/coverage/matricula/components/importar/dialog-importar"
import { useRolImportacion } from "@/features/coverage/matricula/hooks/use-rol-importacion"
import { normalizar, ordenarLocal } from "@/features/coverage/matricula/lib/importar-ui"
import { Buscador } from "@/features/coverage/matricula-complementaria/components/buscador"
import {
  Paginas,
  usePaginado,
} from "@/features/coverage/inscripcion-reservas/components/table/paginado-territorial"

const num = "block text-center tabular-nums"
const cantidad = (n: number | null) => (n == null ? "—" : n.toLocaleString("es-CO"))

const columns: ColumnDef<Importacion>[] = [
  {
    id: "fecha",
    accessorFn: (r) => r.fecha,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Fecha" />,
    meta: { label: "Fecha" },
    cell: ({ row }) => (
      <span className="tabular-nums">{format(parseISO(row.original.fecha), "dd/MM/yyyy H:mm")}</span>
    ),
  },
  {
    id: "tipo",
    accessorFn: (r) => NOMBRE_TIPO_IMPORTACION[r.tipo],
    header: ({ column }) => <DataTableColumnHeader column={column} title="Tipo" />,
    meta: { label: "Tipo" },
    cell: ({ row }) => <span className="whitespace-normal">{NOMBRE_TIPO_IMPORTACION[row.original.tipo]}</span>,
  },
  {
    id: "archivo",
    accessorFn: (r) => r.archivo,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Archivo" />,
    meta: { label: "Archivo" },
    cell: ({ row }) => (
      <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.archivo}</span>
    ),
  },
  {
    id: "usuario",
    accessorFn: (r) => r.usuario,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Usuario" />,
    meta: { label: "Usuario" },
    cell: ({ row }) => <span className="whitespace-normal">{row.original.usuario}</span>,
  },
  ...(
    [
      ["filas", "Filas"],
      ["creadas", "Creadas"],
      ["actualizadas", "Actualizadas"],
    ] as const
  ).map(
    ([k, label]): ColumnDef<Importacion> => ({
      id: k,
      accessorFn: (r) => r[k],
      header: ({ column }) => <DataTableColumnHeader column={column} title={label} className="justify-center" />,
      meta: { label },
      cell: ({ row }) => <span className={num}>{cantidad(row.original[k])}</span>,
    }),
  ),
  {
    id: "errores",
    accessorFn: (r) => r.errores,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Errores" className="justify-center" />,
    meta: { label: "Errores" },
    cell: ({ row }) => (
      <span className="flex justify-center">
        {row.original.errores > 0 ? (
          <Badge variant="soft" color="orange" className="tabular-nums">
            {cantidad(row.original.errores)}
          </Badge>
        ) : (
          <span className="tabular-nums">0</span>
        )}
      </span>
    ),
  },
]

const TIPOS: TipoImportacion[] = ["MATRICULAS", "BARRERAS", "SIMAT"]

/** Lista de importaciones del alcance de quien consulta (C.1.IMP.1, 1a y 1b). */
export function ImportacionesPage() {
  return (
    <TablePaginationProvider>
      <ImportacionesContenido />
    </TablePaginationProvider>
  )
}

function ImportacionesContenido() {
  const { esAdminTerritorial, puedeImportar } = useRolImportacion()
  const { data = [], isPending, isError, error, refetch } = useImportacionesQuery()
  const [texto, setTexto] = useState("")
  const [tipo, setTipo] = useState("")
  const { sorting, goToPage } = useTablePagination()

  const q = normalizar(texto.trim())
  const filtradas = data.filter(
    (i) => (!q || normalizar(`${i.archivo} ${i.usuario}`).includes(q)) && (!tipo || i.tipo === tipo),
  )
  const ordenadas = ordenarLocal(filtradas, sorting, columns)
  const p = usePaginado(ordenadas)
  const { table } = useDataTable({
    ...p.pagination,
    columns,
    data: p.pagina,
    pageCount: p.pageCount,
    getRowId: (r) => String(r.id),
    columnVisibilityStorageKey: "matricula-importaciones-column-visibility",
  })

  const navigate = useNavigate()
  const { importar } = coberturaMatriculaImportacionesRoute.useSearch()
  const abrir = (slug: SlugImportacion) =>
    navigate({ to: paths.app.coberturaMatriculaImportaciones.getHref(), search: { importar: slug } })
  // Quien no importa no abre la carga, y el SIMAT solo lo carga el Administrador territorial, también por la URL.
  const abierto = !puedeImportar || (importar === "simat" && !esAdminTerritorial) ? undefined : importar

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle ruta="Matrícula" onVolver={() => navigate({ to: paths.app.coberturaMatricula.getHref() })}>
          Importaciones
        </TableScreenTitle>
        <TableScreenToolbar>
          <Buscador
            id="importaciones-buscar"
            placeholder="Buscar por archivo o usuario"
            texto={texto}
            filtros={[
              {
                key: "tipo",
                label: "Tipo",
                items: [
                  { value: "", label: "Todos" },
                  ...TIPOS.filter((t) => t !== "SIMAT" || esAdminTerritorial).map((t) => ({
                    value: t,
                    label: NOMBRE_TIPO_IMPORTACION[t],
                  })),
                ],
                value: tipo,
              },
            ]}
            onBuscar={(v, t) => {
              setTipo(v.tipo ?? "")
              setTexto(t)
              goToPage(0)
            }}
            onLimpiar={() => {
              setTipo("")
              setTexto("")
              goToPage(0)
            }}
          />
          {puedeImportar && (
          <TableScreenActions>
            {/* Las cargas secundarias van en un ⋮ para que la fila quede en la línea del buscador. */}
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <DropdownMenuTrigger
                      render={<Button type="button" variant="outline" color="neutral" size="icon" aria-label="Más cargas" />}
                    />
                  }
                >
                  <DotsThreeVerticalIcon />
                </TooltipTrigger>
                <TooltipContent>Más cargas</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" className="min-w-72">
                <DropdownMenuItem onClick={() => abrir("barreras")}>
                  <FileUploadOutlinedIcon />
                  Importar estudiantes con barreras
                </DropdownMenuItem>
                {esAdminTerritorial && (
                  <DropdownMenuItem onClick={() => abrir("simat")}>
                    <FileUploadOutlinedIcon />
                    Cargar matrícula contratada del SIMAT
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button onClick={() => abrir("matriculas")}>
              <FileUploadOutlinedIcon data-icon="inline-start" />
              Importar matrículas
            </Button>
          </TableScreenActions>
          )}
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          emptyMessage={data.length > 0 ? "No hay importaciones con esa búsqueda." : "Aún no hay importaciones."}
          errorMessage={error ? getErrorMessage(error) : undefined}
        />
        <Paginas p={p} viewOptions={<DataTableViewOptions table={table} />} />
      </TableScreenBody>
      <DialogImportar
        slug={abierto}
        onCerrar={() => navigate({ to: paths.app.coberturaMatriculaImportaciones.getHref(), search: {} })}
        onVerImportaciones={() => void refetch()}
      />
    </TableScreen>
  )
}
