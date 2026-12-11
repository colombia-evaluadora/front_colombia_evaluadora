"use no memo"

import { useState } from "react"
import { format } from "date-fns"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { optionTerm } from "@/components/search/query-syntax"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { useQuerySearch } from "@/components/search/use-query-search"
import { SelectOpciones } from "@/components/select-opciones"
import { Field, FieldLabel } from "@/components/ui/field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { useRespuestasIndividualesQuery } from "@/features/comunicaciones/chat/api/query/use-encuesta-query"
import type { Encuesta, RespuestaIndividual } from "@/features/comunicaciones/chat/api/types"
import { BadgeEstadoEncuesta } from "@/features/comunicaciones/espacios/components/badge-estado-encuesta"

const respondio = (r: RespuestaIndividual) => r.opciones.length > 0

const COLUMNAS: ColumnDef<RespuestaIndividual>[] = [
  {
    id: "estudiante",
    accessorKey: "nombre",
    meta: { label: "Estudiante" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Estudiante" />,
    cell: ({ row }) => <span className="font-semibold">{row.original.nombre}</span>,
  },
  {
    id: "respuesta",
    accessorFn: (r) => r.opciones.join(", "),
    meta: { label: "Respuesta vigente" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Respuesta vigente" />,
    cell: ({ row }) => (respondio(row.original) ? row.original.opciones.join(", ") : "—"),
  },
  {
    id: "fecha",
    accessorFn: (r) => r.fecha ?? "",
    meta: { label: "Última respuesta" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Última respuesta" />,
    cell: ({ row }) => (row.original.fecha ? format(new Date(row.original.fecha), "dd/MM HH:mm") : "—"),
  },
  {
    id: "estado",
    accessorFn: (r) => (respondio(r) ? "Respondió" : "Sin responder"),
    meta: { label: "Estado" },
    enableSorting: false,
    header: "Estado",
    cell: ({ row }) =>
      respondio(row.original) ? (
        <Badge variant="soft" color="success">Respondió</Badge>
      ) : (
        <Badge variant="soft" color="neutral">Sin responder</Badge>
      ),
  },
]

const valor = (r: RespuestaIndividual, columna: string) =>
  columna === "estudiante"
    ? r.nombre
    : columna === "respuesta"
      ? r.opciones.join(", ")
      : columna === "fecha"
        ? (r.fecha ?? "")
        : respondio(r) ? "1" : "0"

type FiltroEstado = "" | "RESPONDIO" | "SIN_RESPONDER"
const ETIQUETA_ESTADO: Record<FiltroEstado, string> = { "": "Todos", RESPONDIO: "Respondió", SIN_RESPONDER: "Sin responder" }
const OPCIONES_ESTADO = (Object.keys(ETIQUETA_ESTADO) as FiltroEstado[]).map((k) => ({ value: k, label: ETIQUETA_ESTADO[k] }))

function Contenido({
  encuesta: e,
  datos,
  isPending,
  isError,
  onRetry,
  onVolver,
}: {
  encuesta: Encuesta
  datos: RespuestaIndividual[]
  isPending: boolean
  isError: boolean
  onRetry: () => void
  onVolver: () => void
}) {
  const [busqueda, setBusqueda] = useState("")
  const [estado, setEstado] = useState<FiltroEstado>("")
  const [borrador, setBorrador] = useState<FiltroEstado>("")
  const [abierto, setAbierto] = useState(false)
  const paginacion = useTablePagination()

  const texto = busqueda.trim().toLocaleLowerCase("es")
  const filas = datos.filter(
    (r) =>
      (!texto || r.nombre.toLocaleLowerCase("es").includes(texto)) &&
      (estado === "" || (estado === "RESPONDIO") === respondio(r)),
  )
  const [orden] = paginacion.sorting
  const ordenadas = orden
    ? [...filas].sort((a, b) => {
        const r = valor(a, orden.id).localeCompare(valor(b, orden.id), "es", { numeric: true })
        return orden.desc ? -r : r
      })
    : filas
  const pageCount = Math.max(1, Math.ceil(ordenadas.length / paginacion.pageSize))
  const pageIndex = Math.min(paginacion.pageIndex, pageCount - 1)
  const pagina = ordenadas.slice(pageIndex * paginacion.pageSize, (pageIndex + 1) * paginacion.pageSize)

  const { table } = useDataTable({
    columns: COLUMNAS,
    data: pagina,
    pageCount,
    getRowId: (r) => String(r.usuarioId),
    ...paginacion,
    pageIndex,
    columnVisibilityStorageKey: "encuesta-espacio-respuestas-column-visibility",
  })

  const cambiar = (v: { busqueda?: string; estado?: FiltroEstado }) => {
    if (v.busqueda !== undefined) setBusqueda(v.busqueda)
    if (v.estado !== undefined) setEstado(v.estado)
    paginacion.goToPage(0)
  }
  const limpiarFiltros = () => {
    setBorrador("")
    cambiar({ estado: "" })
  }
  const consulta = useQuerySearch<{ busqueda: string; estado: FiltroEstado }>({
    syntax: {
      empty: { busqueda: "", estado: "" },
      freeText: { key: "texto", field: "busqueda" },
      terms: [optionTerm("estado", "estado", OPCIONES_ESTADO.filter((o) => o.value))],
    },
    filters: { busqueda, estado },
    applyFilters: cambiar,
  })
  const pregunta = e.preguntas[0]?.texto ?? e.nombre

  return (
    <section aria-label="Respuestas individuales" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <h2 className="flex min-w-0 flex-wrap items-center gap-2 text-lg font-semibold">
          <span className="min-w-0 truncate">Respuestas individuales · {pregunta}</span>
          <BadgeEstadoEncuesta encuesta={e} />
        </h2>
        <Button variant="outline" color="neutral" onClick={onVolver}>
          <ArrowLeftIcon data-icon="inline-start" />
          Volver
        </Button>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-2">
          <SearchQueryBar
            id="respuestas-encuesta-q"
            label="Buscar por estudiante"
            placeholder="Buscar por estudiante"
            value={consulta.search}
            onValueChange={consulta.setSearch}
            onClearAll={() => {
              consulta.setSearch("")
              setBorrador("")
              cambiar({ busqueda: "", estado: "" })
              setAbierto(false)
            }}
            onClearFilters={limpiarFiltros}
            activeFilterCount={(estado ? 1 : 0) + (busqueda ? 1 : 0)}
            badgeCount={estado ? 1 : 0}
            open={abierto}
            onOpenChange={(o) => {
              if (o) setBorrador(estado)
              setAbierto(o)
            }}
            onApply={() => {
              cambiar({ estado: borrador })
              setAbierto(false)
            }}
            size="sm"
          >
            <div className="flex flex-col gap-3 px-4">
              <Field variant="outlined">
                <FieldLabel htmlFor="respuestas-encuesta-estado">Estado</FieldLabel>
                <SelectOpciones
                  id="respuestas-encuesta-estado"
                  value={borrador}
                  onValueChange={(x) => setBorrador(x as FiltroEstado)}
                  opciones={OPCIONES_ESTADO}
                />
              </Field>
            </div>
          </SearchQueryBar>
        </div>
        <DataTableViewOptions table={table} />
      </div>
      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        onRetry={onRetry}
        emptyMessage="No hay estudiantes que coincidan con la búsqueda."
      />
      <Pagination
        pageIndex={pageIndex}
        pageCount={pageCount}
        canPrev={pageIndex > 0}
        canNext={pageIndex < pageCount - 1}
        onPageChange={paginacion.goToPage}
        totalCount={filas.length}
        pageSize={paginacion.pageSize}
        onPageSizeChange={paginacion.setPageSize}
      />
    </section>
  )
}

/**
 * Respuestas individuales (M.3.HER.7, Regla 53): solo el docente. Cada estudiante con su respuesta
 * vigente y la fecha de la última; quien no ha respondido aparece como «Sin responder». Búsqueda,
 * filtro, orden y paginación en estado local: la URL es la del espacio.
 */
export function RespuestasIndividualesEncuesta({ encuesta, onVolver }: { encuesta: Encuesta; onVolver: () => void }) {
  const { data = [], isPending, isError, refetch } = useRespuestasIndividualesQuery(encuesta.conversacionId, true)
  return (
    <TablePaginationProvider defaultPageSize={12}>
      <Contenido
        encuesta={encuesta}
        datos={data}
        isPending={isPending}
        isError={isError}
        onRetry={() => void refetch()}
        onVolver={onVolver}
      />
    </TablePaginationProvider>
  )
}
