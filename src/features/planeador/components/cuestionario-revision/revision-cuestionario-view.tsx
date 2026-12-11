"use no memo"

import { useState } from "react"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { optionTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { useQuerySearch } from "@/components/search/use-query-search"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { PaperPlaneTiltIcon } from "@/components/ui/icons"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toSelectItemsMap } from "@/lib/catalog-options"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { useDataTable } from "@/hooks/use-data-table"
import { useRevisionCuestionarioQuery } from "@/features/planeador/api/query/use-cuestionario-query"
import type {
  CuestionarioEstadoPublicacion,
  CuestionarioEstadoRevision,
} from "@/features/planeador/api/types/cuestionario"
import type { RegistroEstudiante } from "@/features/planeador/components/cuestionario-revision/acciones-cuestionario"
import { createRevisionColumns } from "@/features/planeador/components/cuestionario-revision/columns-revision-cuestionario"
import type { RevisionCuestionarioControl } from "@/features/planeador/hooks/use-revision-cuestionario"
import {
  ETIQUETA_PUBLICACION,
  ETIQUETA_REVISION,
  MENSAJE_SIN_LISTOS,
} from "@/features/planeador/lib/revision-cuestionario"
import { getErrorMessage } from "@/lib/api-client"

interface FiltrosRevision {
  buscar: string
  revision: string
  publicacion: string
}

const FILTROS_VACIOS: FiltrosRevision = { buscar: "", revision: "", publicacion: "" }
const TODOS = "todos"

const OPCIONES_REVISION = Object.entries(ETIQUETA_REVISION).map(([value, label]) => ({ value, label }))
const OPCIONES_PUBLICACION = Object.entries(ETIQUETA_PUBLICACION).map(([value, label]) => ({ value, label }))

const SYNTAX: QuerySyntax<FiltrosRevision> = {
  empty: FILTROS_VACIOS,
  freeText: { key: "estudiante", field: "buscar" },
  terms: [
    optionTerm("revision", "revision", OPCIONES_REVISION),
    optionTerm("publicacion", "publicacion", OPCIONES_PUBLICACION),
  ],
}

interface RevisionCuestionarioViewProps {
  control: RevisionCuestionarioControl
  registro: RegistroEstudiante
  conAprobacion: boolean
}

/** A.2.CUE.3: una fila por estudiante con sus intentos, revisión y publicación; paginada y filtrada en el servidor. */
export function RevisionCuestionarioView(props: RevisionCuestionarioViewProps) {
  return (
    <TablePaginationProvider defaultPageSize={10}>
      <Revision {...props} />
    </TablePaginationProvider>
  )
}

function SelectFiltro({
  id,
  etiqueta,
  opciones,
  value,
  onChange,
}: {
  id: string
  etiqueta: string
  opciones: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}) {
  const todas = [{ value: TODOS, label: "Todos" }, ...opciones]
  return (
    <Field variant="outlined">
      <FieldLabel htmlFor={id}>{etiqueta}</FieldLabel>
      <Select items={toSelectItemsMap(todas)} value={value || TODOS} onValueChange={(v) => onChange(!v || v === TODOS ? "" : v)}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {todas.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

function Revision({ control, registro, conAprobacion }: RevisionCuestionarioViewProps) {
  const pagination = useTablePagination()
  const [filtros, setFiltros] = useState(FILTROS_VACIOS)
  const [borrador, setBorrador] = useState(FILTROS_VACIOS)
  const [abierto, setAbierto] = useState(false)

  const { data, isPending, isError, error, refetch } = useRevisionCuestionarioQuery({
    actividadId: control.actividadId,
    buscar: filtros.buscar,
    estadoRevision: (filtros.revision || undefined) as CuestionarioEstadoRevision | undefined,
    estadoPublicacion: (filtros.publicacion || undefined) as CuestionarioEstadoPublicacion | undefined,
    page: pagination.pageIndex + 1,
    size: pagination.pageSize,
  })
  const filas = data?.rows ?? []
  const totalCount = data?.totalCount ?? 0
  const pageCount = Math.max(1, Math.ceil(totalCount / pagination.pageSize))

  const { puedeEditar, publicarTodos } = control
  const { table } = useDataTable({
    columns: createRevisionColumns({ control, registro, conAprobacion }),
    data: filas,
    pageCount,
    getRowId: (fila) => String(fila.pkTactividadEstudiante),
    ...pagination,
    columnVisibilityStorageKey: "planeador-revision-cuestionario-columnas",
  })

  function aplicar(next: FiltrosRevision) {
    setFiltros(next)
    pagination.goToPage(0)
  }

  const { search, setSearch, freeText } = useQuerySearch({ syntax: SYNTAX, filters: filtros, applyFilters: aplicar })
  const activos = [filtros.buscar, filtros.revision, filtros.publicacion].filter(Boolean).length
  const listos = control.listos

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SearchQueryBar
          className="min-w-64 flex-1"
          id="buscar-revision-cuestionario"
          label="Buscar por estudiante, revisión o publicación…"
          placeholder="Buscar por"
          value={search}
          onValueChange={setSearch}
          onClearAll={() => {
            setSearch("")
            aplicar(FILTROS_VACIOS)
            setAbierto(false)
          }}
          onClearFilters={() => {
            setBorrador({ ...FILTROS_VACIOS, buscar: freeText })
            aplicar({ ...FILTROS_VACIOS, buscar: freeText })
            setAbierto(false)
          }}
          activeFilterCount={activos}
          badgeCount={activos - (filtros.buscar ? 1 : 0)}
          open={abierto}
          onOpenChange={(next) => {
            if (next) setBorrador(filtros)
            setAbierto(next)
          }}
          onApply={() => {
            aplicar({ ...borrador, buscar: freeText })
            setAbierto(false)
          }}
        >
          <div className="flex flex-col gap-4">
            <SelectFiltro
              id="filtro-revision"
              etiqueta="Revisión"
              opciones={OPCIONES_REVISION}
              value={borrador.revision}
              onChange={(revision) => setBorrador((b) => ({ ...b, revision }))}
            />
            <SelectFiltro
              id="filtro-publicacion"
              etiqueta="Publicación"
              opciones={OPCIONES_PUBLICACION}
              value={borrador.publicacion}
              onChange={(publicacion) => setBorrador((b) => ({ ...b, publicacion }))}
            />
          </div>
        </SearchQueryBar>
      </div>

      <DataTable
        table={table}
        isPending={isPending}
        isError={isError}
        errorMessage={isError ? getErrorMessage(error) : undefined}
        onRetry={() => refetch()}
        emptyMessage="Esta actividad todavía no tiene estudiantes asignados."
      />
      <Pagination
        viewOptions={<DataTableViewOptions table={table} />}
        pageIndex={pagination.pageIndex}
        pageCount={pageCount}
        canPrev={pagination.pageIndex > 0}
        canNext={pagination.pageIndex + 1 < pageCount}
        totalCount={totalCount}
        pageSize={pagination.pageSize}
        onPageChange={pagination.goToPage}
        onPageSizeChange={pagination.setPageSize}
      />

      <div className="flex justify-end">
        <Button
          color="primary"
          type="button"
          disabled={listos.length === 0 || !puedeEditar}
          title={listos.length === 0 ? MENSAJE_SIN_LISTOS : undefined}
          onClick={publicarTodos}
        >
          <PaperPlaneTiltIcon data-icon="inline-start" />
          Confirmar y publicar resultados
        </Button>
      </div>
    </div>
  )
}
