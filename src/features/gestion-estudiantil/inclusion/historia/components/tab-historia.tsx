"use no memo"

import { useState } from "react"
import type { SortingState } from "@tanstack/react-table"
import { useNavigate } from "@tanstack/react-router"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { Pagination } from "@/components/pagination"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"

import { conOrdenServidor, ordenServidor } from "@/features/gestion-estudiantil/commons/utils/orden-servidor"
import { columnasGestionables } from "@/features/gestion-estudiantil/inclusion/utils/columnas-gestionables"
import { FILTROS_VACIOS, type HistoriaFiltros } from "@/features/gestion-estudiantil/inclusion/historia/api/types"
import { useCustodiosFiltroQuery, useHistoriaListaQuery, useHistoriaResumenQuery } from "@/features/gestion-estudiantil/inclusion/historia/api/use-historia-query"
import { BusquedaHistoria } from "@/features/gestion-estudiantil/inclusion/historia/components/busqueda-historia"
import { buildColumnasHistoria, ORDEN_HISTORIA } from "@/features/gestion-estudiantil/inclusion/historia/components/columnas-historia"
import { DialogosHistoria, type DialogoHistoria } from "@/features/gestion-estudiantil/inclusion/historia/components/dialogos-historia"
import { useGradosFiltroQuery } from "@/features/gestion-estudiantil/inclusion/piar/api/query/use-piar-query"
import { mensajePiar } from "@/features/gestion-estudiantil/inclusion/piar/utils/errores-piar"

/** G.4.HIS.1, 1a, 1b y 1c: una fila por estudiante con PIAR o con Revisión concluida sin ajustes. */
export function TabHistoria() {
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [filtros, setFiltros] = useState<HistoriaFiltros>(FILTROS_VACIOS)
  const [pag, setPag] = useState({ i: 0, s: 10 })
  const [sorting, setSorting] = useState<SortingState>([])
  const [dialogo, setDialogo] = useState<DialogoHistoria | null>(null)

  const lista = useHistoriaListaQuery({ search, filtros, pageIndex: pag.i, pageSize: pag.s, orden: ordenServidor(sorting, ORDEN_HISTORIA) })
  const resumen = useHistoriaResumenQuery(search, filtros)
  const grados = useGradosFiltroQuery()

  const rows = lista.data?.rows
  const custodios = useCustodiosFiltroQuery()

  const columns = conOrdenServidor(
    columnasGestionables(
      buildColumnasHistoria({
        verHistoria: (r) => navigate({ to: paths.app.historiaDetalle.getHref(r.id) }),
        cambiarCustodia: (r) => setDialogo({ tipo: "custodia", objetivo: { id: r.id, estudiante: r.estudiante_nombre }, actual: r.fk_tfuncionario_custodia }),
        confirmarRecepcion: (r) => setDialogo({ tipo: "recepcion", objetivo: { id: r.id, estudiante: r.estudiante_nombre } }),
        registrarEntrega: (r) => setDialogo({ tipo: "entrega", objetivo: { id: r.id, estudiante: r.estudiante_nombre } }),
      }),
    ),
    ORDEN_HISTORIA,
  )
  const { table } = useDataTable({
    columns,
    data: rows ?? [],
    pageCount: lista.data?.pageCount ?? 1,
    getRowId: (r) => String(r.id),
    pageIndex: pag.i,
    pageSize: pag.s,
    goToPage: (i) => setPag((p) => ({ ...p, i })),
    setPageSize: (s) => setPag({ i: 0, s }),
    sorting,
    setSorting: (s) => {
      setSorting(s)
      setPag((p) => ({ ...p, i: 0 }))
    },
    columnVisibilityStorageKey: "historia-escolar-column-visibility",
  })

  // HIS.1b rige solo sin filtros; con filtros y sin filas es HIS.1c.
  const sinHistorias = resumen.data?.estado === "SIN_HISTORIAS"
  const hayFiltros = resumen.data?.hay_filtros ?? (Boolean(search) || Object.values(filtros).some(Boolean))

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <BusquedaHistoria
          search={search}
          filtros={filtros}
          onSearch={(v) => {
            setSearch(v)
            setPag((p) => ({ ...p, i: 0 }))
          }}
          onFiltros={(f) => {
            setFiltros(f)
            setPag((p) => ({ ...p, i: 0 }))
          }}
          grados={grados.data ?? []}
          custodios={custodios.data ?? []}
        />
      </div>
      <DataTable
        table={table}
        isPending={lista.isPending}
        isError={lista.isError}
        onRetry={() => lista.refetch()}
        growColumnId="estudiante"
        emptyMessage={sinHistorias || !hayFiltros ? "Aún no hay historias escolares." : "Ningún resultado con estos filtros."}
        errorMessage={lista.error ? mensajePiar(lista.error, "historia escolar") : undefined}
      />
      <Pagination
        viewOptions={<DataTableViewOptions table={table} />}
        pageIndex={pag.i}
        pageCount={lista.data?.pageCount ?? 1}
        canPrev={pag.i > 0}
        canNext={pag.i < (lista.data?.pageCount ?? 1) - 1}
        onPageChange={(i) => setPag((p) => ({ ...p, i }))}
        totalCount={lista.data?.totalCount ?? 0}
        pageSize={pag.s}
        onPageSizeChange={(s) => setPag({ i: 0, s })}
      />
      <DialogosHistoria dialogo={dialogo} onClose={() => setDialogo(null)} />
    </div>
  )
}
