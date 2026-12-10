"use no memo"

import type { ColumnDef } from "@tanstack/react-table"
import { Link } from "@tanstack/react-router"
import { format, parseISO } from "date-fns"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon, FileUploadOutlinedIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"

import {
  NOMBRE_TIPO_IMPORTACION,
  useImportacionesQuery,
  type Importacion,
} from "@/features/coverage/matricula/api/importaciones"
import { useRolImportacion } from "@/features/coverage/matricula/hooks/use-rol-importacion"
import {
  Paginas,
  usePaginado,
} from "@/features/coverage/inscripcion-reservas/components/table/paginado-territorial"

const num = "text-center tabular-nums"
const cantidad = (n: number | null) => (n == null ? "—" : n.toLocaleString("es-CO"))

const columns: ColumnDef<Importacion>[] = [
  {
    id: "fecha",
    accessorFn: (r) => r.fecha,
    header: "Fecha",
    meta: { label: "Fecha" },
    cell: ({ row }) => (
      <span className="tabular-nums">{format(parseISO(row.original.fecha), "dd/MM/yyyy H:mm")}</span>
    ),
  },
  {
    id: "tipo",
    accessorFn: (r) => r.tipo,
    header: "Tipo",
    meta: { label: "Tipo" },
    cell: ({ row }) => NOMBRE_TIPO_IMPORTACION[row.original.tipo],
  },
  {
    id: "archivo",
    accessorFn: (r) => r.archivo,
    header: "Archivo",
    meta: { label: "Archivo" },
    cell: ({ row }) => (
      <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.archivo}</span>
    ),
  },
  {
    id: "usuario",
    accessorFn: (r) => r.usuario,
    header: "Usuario",
    meta: { label: "Usuario" },
    cell: ({ row }) => <span className="whitespace-normal">{row.original.usuario}</span>,
  },
  ...(
    [
      ["filas", "Filas"],
      ["creadas", "Creadas"],
      ["actualizadas", "Actualizadas"],
      ["errores", "Errores"],
    ] as const
  ).map(
    ([k, label]): ColumnDef<Importacion> => ({
      id: k,
      accessorFn: (r) => r[k],
      header: () => <span className={`block ${num}`}>{label}</span>,
      meta: { label },
      cell: ({ row }) => <span className={`block ${num}`}>{cantidad(row.original[k])}</span>,
    }),
  ),
]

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
  const p = usePaginado(data)
  const { table } = useDataTable({
    ...p.pagination,
    columns,
    data: p.pagina,
    pageCount: p.pageCount,
    getRowId: (r) => String(r.id),
    columnVisibilityStorageKey: "matricula-importaciones-column-visibility",
  })

  const cargar = (slug: "matriculas" | "barreras" | "simat", texto: string, primario = false) => (
    <Button
      render={<Link to={paths.app.coberturaMatriculaImportar.getHref(slug)} />}
      nativeButton={false}
      variant={primario ? "fill" : "outline"}
      color={primario ? "primary" : "neutral"}
    >
      <FileUploadOutlinedIcon data-icon="inline-start" />
      {texto}
    </Button>
  )

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle>Importaciones</TableScreenTitle>
        <TableScreenToolbar>
          <Button
            render={<Link to={paths.app.coberturaMatricula.getHref()} />}
            nativeButton={false}
            variant="outline"
            color="neutral"
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Volver
          </Button>
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        {/* Las cargas van en el cuerpo para que el título se lea completo con cualquier rol (C.1.IMP.1). */}
        {puedeImportar && (
          <TableScreenActions className="flex-wrap justify-end">
            {esAdminTerritorial && cargar("simat", "Cargar matrícula contratada del SIMAT")}
            {cargar("barreras", "Importar estudiantes con barreras")}
            {cargar("matriculas", "Importar matrículas", true)}
          </TableScreenActions>
        )}
        <DataTable
          table={table}
          isPending={isPending}
          isError={isError}
          onRetry={refetch}
          emptyMessage="Aún no hay importaciones."
          errorMessage={error ? getErrorMessage(error) : undefined}
        />
        <Paginas p={p} viewOptions={<DataTableViewOptions table={table} />} />
      </TableScreenBody>
    </TableScreen>
  )
}
