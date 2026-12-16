"use no memo"

import type { ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { ExportDialog } from "@/components/export-dialog"
import { TableScreenActions, TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle, TableScreenToolbar } from "@/components/layout/table-screen"
import { Pagination } from "@/components/pagination"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"
import { downloadReport } from "@/lib/report-client"

import { ComboOpciones } from "@/features/gestion-estudiantil/commons/components/combo-opciones"
import { useContextoDesempenoQuery } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import { toResultadosBody, useResultadosConsolidadoQuery } from "@/features/evaluacion-desempeno/api/query/use-consolidado-query"
import type { AgruparConsolidado, ResultadoConsolidado, ResultadosConsolidadoParams } from "@/features/evaluacion-desempeno/api/types"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"
import { ExportacionEstructurada } from "@/features/evaluacion-desempeno/components/consolidado/exportacion-estructurada"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { textoReserva, type CeldaNivel } from "@/features/evaluacion-desempeno/lib/consolidado"
import { opcionesCiclo } from "@/features/evaluacion-desempeno/lib/formato"
import { desempenoConsolidadoRoute } from "@/router"

/** Columnas de nivel (`ED_NIVEL_DESEMPENO`), con la celda del back que reserva cada una. */
const NIVELES: { id: "sobresaliente" | "satisfactorio" | "noSatisfactorio"; celda: CeldaNivel; label: string }[] = [
  { id: "sobresaliente", celda: "sobresaliente", label: "Sobresaliente" },
  { id: "satisfactorio", celda: "satisfactorio", label: "Satisfactorio" },
  { id: "noSatisfactorio", celda: "no_satisfactorio", label: "No satisfactorio" },
]

const AGRUPAR_DEFECTO: AgruparConsolidado = "ESTABLECIMIENTO"

/**
 * Resultados agregados (D.4.CON.2): solo evaluaciones En firme, con la distribución por nivel agrupada según «Agrupar
 * por». El back reserva las celdas con menos evaluaciones que el grupo mínimo (y la siguiente más pequeña cuando el
 * total permitiría deducirla, `lib/consolidado.ts`): llegan en null y aquí se escribe «Reservado» con su explicación.
 */
export function ResultadosConsolidadoTab({ tabs }: { tabs: ReactNode }) {
  const search = desempenoConsolidadoRoute.useSearch()
  const navegar = desempenoConsolidadoRoute.useNavigate()
  const agrupaciones = useLista("ED_AGRUPAR_CONSOLIDADO")
  const territorial = useContextoDesempenoQuery().data?.nivel === "TERRITORIAL"
  const params: ResultadosConsolidadoParams = {
    buscar: search.buscar ?? "",
    ciclo: search.ciclo ?? null,
    agrupar: search.agrupar ?? AGRUPAR_DEFECTO,
    page: search.page,
    pageSize: search.pageSize,
  }
  const q = useResultadosConsolidadoQuery(params)
  const paginar = (p: { page?: number; pageSize?: number }) => navegar({ search: (prev) => ({ ...prev, ...p }), replace: true })
  const etiquetaGrupo = agrupaciones.etiqueta(params.agrupar)

  const columnas: ColumnDef<ResultadoConsolidado>[] = [
    {
      id: "grupo",
      accessorKey: "grupo",
      header: () => etiquetaGrupo,
      meta: { label: "Agrupación" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.grupo}</span>,
    },
    {
      id: "enFirme",
      accessorKey: "enFirme",
      header: () => <div className="text-center">Evaluaciones en firme</div>,
      meta: { label: "Evaluaciones en firme" },
      enableSorting: false,
      cell: ({ row }) => <div className="text-center tabular-nums">{row.original.enFirme}</div>,
    },
    ...NIVELES.map(
      (n): ColumnDef<ResultadoConsolidado> => ({
        id: n.id,
        accessorFn: (r) => r[n.id],
        header: () => <div className="text-center">{n.label}</div>,
        meta: { label: n.label },
        enableSorting: false,
        cell: ({ row }) => {
          const r = row.original
          const reserva = r.reservadas.find((x) => x.celda === n.celda)
          if (reserva) {
            return (
              <div className="flex justify-center">
                <TituloConAyuda titulo="Reservado" ayuda={textoReserva(reserva.motivo, r.grupoMinimo)}>
                  <em className="text-muted-foreground">Reservado</em>
                </TituloConAyuda>
              </div>
            )
          }
          return <div className="text-center tabular-nums">{r[n.id] ?? "—"}</div>
        },
      }),
    ),
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: q.data?.rows ?? [],
    pageCount: q.data?.pageCount ?? 1,
    getRowId: (r) => r.grupo,
    pageIndex: params.page,
    pageSize: params.pageSize,
    goToPage: (page) => paginar({ page }),
    setPageSize: (pageSize) => paginar({ pageSize, page: 0 }),
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "desempeno-consolidado-resultados-column-visibility",
  })

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle>Consolidado</TableScreenTitle>
        <TableScreenTabs>{tabs}</TableScreenTabs>
        <TableScreenToolbar>
          {/* Buscador y «Agrupar por» a la izquierda, Exportar a la derecha: una sola línea (CLAUDE.md §13). */}
          <div className="flex min-w-0 flex-1 flex-wrap items-end gap-4">
            <BuscadorFiltros
              id="desempeno-consolidado-resultados-buscar"
              label="Buscar por establecimiento"
              className="max-w-xl sm:w-full sm:flex-1"
              buscar={params.buscar}
              filtros={[{ clave: "ciclo", label: "Ciclo", opciones: opcionesCiclo() }]}
              valores={{ ciclo: params.ciclo ? String(params.ciclo) : "" }}
              onCambiar={({ buscar, valores }) =>
                navegar({
                  search: (prev) => ({ ...prev, buscar: buscar || undefined, ciclo: valores.ciclo ? Number(valores.ciclo) : undefined, page: 0 }),
                  replace: true,
                })
              }
            />
            <ComboOpciones
              id="desempeno-consolidado-agrupar"
              label="Agrupar por"
              value={params.agrupar}
              options={agrupaciones.opciones}
              todos=""
              size="default"
              className="w-60 gap-2"
              onChange={(v) =>
                navegar({
                  search: (prev) => ({ ...prev, agrupar: v && v !== AGRUPAR_DEFECTO ? (v as AgruparConsolidado) : undefined, page: 0 }),
                  replace: true,
                })
              }
            />
          </div>
          <TableScreenActions>
            {/* La entidad territorial exporta el archivo estructurado (D.8.EXP.1, informe §2.2). */}
            {territorial ? (
              <ExportacionEstructurada agruparInicial={params.agrupar} />
            ) : (
            <ExportDialog
              label="Exportar resultados agregados"
              description="Exporta los resultados agregados con los filtros aplicados, con las mismas celdas reservadas."
              texto="Exportar"
              onExport={(format) =>
                downloadReport("ed-consolidado", {
                  format,
                  filters: { ...toResultadosBody({ ...params, page: 0 }), VISTA: "RESULTADOS" },
                  columns: ["grupo", "en_firme", "sobresaliente", "satisfactorio", "no_satisfactorio"],
                })
              }
            />
            )}
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        <DataTable
          table={table}
          isPending={q.isPending}
          isError={q.isError}
          onRetry={() => void q.refetch()}
          errorMessage={q.error ? getErrorMessage(q.error) : undefined}
          emptyMessage="No hay resultados en firme para mostrar."
        />
        <Pagination
          pageIndex={params.page}
          pageCount={q.data?.pageCount ?? 1}
          canPrev={params.page > 0}
          canNext={params.page < (q.data?.pageCount ?? 1) - 1}
          onPageChange={(page) => paginar({ page })}
          totalCount={q.data?.totalCount ?? 0}
          pageSize={params.pageSize}
          onPageSizeChange={(pageSize) => paginar({ pageSize, page: 0 })}
          viewOptions={<DataTableViewOptions table={table} />}
        />
      </TableScreenBody>
    </>
  )
}
