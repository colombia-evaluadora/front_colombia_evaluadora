"use no memo"

import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import {
  TableScreen,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { optionTerm, type QuerySyntax } from "@/components/search/query-syntax"
import { SearchQueryBar } from "@/components/search/search-query-bar"
import { useQuerySearch } from "@/components/search/use-query-search"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Badge } from "@/components/ui/badge"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"

import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { Paginas, usePaginado } from "@/features/coverage/inscripcion-reservas/components/table/paginado-territorial"
import {
  SITUACION_CONSULTA,
  useConsultaAcudientesQuery,
  type ConsultaAcudiente,
  type SituacionConsulta,
} from "@/features/inicio/api/query/use-consulta-acudientes-query"

const COLOR: Record<SituacionConsulta, "success" | "warning" | "neutral"> = { "3_4": "success", "1_2": "warning", SIN: "neutral" }
const OPCIONES_SITUACION = (Object.keys(SITUACION_CONSULTA) as SituacionConsulta[]).map((v) => ({ value: v, label: SITUACION_CONSULTA[v] }))

interface Filtros {
  situacion: string
}
const SIN_FILTROS: Filtros = { situacion: "" }

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

const fecha = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(`${iso}T00:00:00`)) : "—"

const COLUMNAS: ColumnDef<ConsultaAcudiente>[] = [
  { id: "estudiante", accessorKey: "estudiante", header: "Estudiante", meta: { label: "Estudiante" }, enableSorting: false },
  { id: "acudiente", accessorKey: "acudiente", header: "Acudiente", meta: { label: "Acudiente" }, enableSorting: false },
  {
    id: "semanas",
    accessorKey: "semanas",
    meta: { label: "Semanas" },
    enableSorting: false,
    header: () => <span className="flex justify-center">Semanas</span>,
    cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.semanas}</span>,
  },
  {
    id: "ultimaConsulta",
    accessorKey: "ultimaConsulta",
    header: "Última consulta",
    meta: { label: "Última consulta" },
    enableSorting: false,
    cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.ultimaConsulta)}</span>,
  },
  {
    id: "situacion",
    accessorKey: "situacion",
    meta: { label: "Situación" },
    enableSorting: false,
    header: () => (
      <TituloConAyuda
        titulo="Situación"
        ayuda="«Sin consultas» es una señal para comunicarse con la familia, conocer posibles dificultades de acceso y ofrecer orientación; no es una calificación."
      />
    ),
    cell: ({ row }) => (
      <Badge variant="soft" color={COLOR[row.original.situacion]}>
        {SITUACION_CONSULTA[row.original.situacion]}
      </Badge>
    ),
  },
]

/**
 * Detalle de la consulta de los acudientes del grupo (H.1.RGR.1b), al que lleva Ver de la tarjeta Regularidad de
 * consulta de los acudientes. Últimas cuatro semanas, consultas efectivas en el portal.
 */
export function ConsultaAcudientesPage() {
  return (
    <TablePaginationProvider>
      <ConsultaAcudientesContenido />
    </TablePaginationProvider>
  )
}

function ConsultaAcudientesContenido() {
  const navigate = useNavigate()
  const q = useConsultaAcudientesQuery()
  const [texto, setTexto] = useState("")
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS)
  const [borrador, setBorrador] = useState<Filtros>(SIN_FILTROS)
  const [abierto, setAbierto] = useState(false)

  // Filtros como el Observador: el panel aplica y lo aplicado se escribe en el buscador (`situacion:(…)`).
  const syntax: QuerySyntax<Filtros & { texto: string }> = {
    empty: { ...SIN_FILTROS, texto: "" },
    freeText: { key: "texto", field: "texto" },
    terms: [optionTerm("situacion", "situacion", OPCIONES_SITUACION)],
  }
  const { search, setSearch } = useQuerySearch({
    syntax,
    filters: { ...filtros, texto },
    applyFilters: ({ texto: t, ...f }) => {
      setTexto(t)
      setFiltros(f)
    },
  })

  const filas = (q.data?.filas ?? []).filter(
    (f) =>
      (!filtros.situacion || f.situacion === filtros.situacion) &&
      (!texto.trim() || normalizar(`${f.estudiante} ${f.acudiente}`).includes(normalizar(texto.trim()))),
  )
  const p = usePaginado(filas)
  const { table } = useDataTable({
    ...p.pagination,
    columns: COLUMNAS,
    data: p.pagina,
    pageCount: p.pageCount,
    getRowId: (f) => `${f.estudiante}-${f.acudiente}`,
    columnVisibilityStorageKey: "inicio-consulta-acudientes-column-visibility",
  })

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle
          ruta="Inicio"
          onVolver={() => navigate({ to: paths.app.inicio.getHref() })}
          description="Últimas 4 semanas · consultas efectivas en el portal, no el inicio de sesión."
        >
          Consulta de los acudientes{q.data ? ` — ${q.data.grupo}` : ""}
        </TableScreenTitle>
        <TableScreenToolbar>
          <SearchQueryBar
            id="buscar-consulta-acudientes"
            label="Buscar por estudiante o acudiente"
            placeholder="Buscar por estudiante o acudiente"
            value={search}
            onValueChange={setSearch}
            onClearAll={() => {
              setTexto("")
              setFiltros(SIN_FILTROS)
              setBorrador(SIN_FILTROS)
              setAbierto(false)
            }}
            onClearFilters={() => {
              setBorrador(SIN_FILTROS)
              setFiltros(SIN_FILTROS)
            }}
            activeFilterCount={(filtros.situacion ? 1 : 0) + (texto ? 1 : 0)}
            badgeCount={filtros.situacion ? 1 : 0}
            open={abierto}
            onOpenChange={(v) => {
              if (v) setBorrador(filtros)
              setAbierto(v)
            }}
            onApply={() => {
              setFiltros(borrador)
              setAbierto(false)
            }}
            size="sm"
          >
            <div className="px-4">
              <ComboOpciones
                id="consulta-situacion"
                label="Situación"
                value={borrador.situacion}
                options={OPCIONES_SITUACION}
                todos="Todas"
                onChange={(situacion) => setBorrador({ situacion })}
              />
            </div>
          </SearchQueryBar>
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={q.isPending}
          isError={q.isError}
          onRetry={() => void q.refetch()}
          errorMessage={q.error ? getErrorMessage(q.error) : undefined}
          emptyMessage="No hay acudientes que coincidan con la búsqueda."
        />
        <Paginas p={p} viewOptions={<DataTableViewOptions table={table} />} />
      </TableScreenBody>
    </TableScreen>
  )
}
