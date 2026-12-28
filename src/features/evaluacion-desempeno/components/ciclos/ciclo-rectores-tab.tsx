"use no memo"

import { useState, type ReactNode } from "react"
import type { ColumnDef } from "@tanstack/react-table"

import { AccionesFila, anchoAccionesFila } from "@/components/acciones-fila"
import { DataTable, DataTableViewOptions } from "@/components/data-table"
import { TableScreenActions, TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle, TableScreenToolbar } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Button } from "@/components/ui/button"
import { ControlPointIcon, EyeIcon, PersonCheckIcon, UserSwitchIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { useDataTable } from "@/hooks/use-data-table"
import { getErrorMessage } from "@/lib/api-client"

import {
  useCicloRectoresActualQuery,
  useRectoresQuery,
  useUsuariosTerritorialesQuery,
} from "@/features/evaluacion-desempeno/api/query/use-ciclos-query"
import type { EstadoEvaluacion, EvaluacionRector, RectoresParams } from "@/features/evaluacion-desempeno/api/types"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"
import { DialogAbrirCicloRectores } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-ciclo"
import { DialogEvaluadorRectores, DialogSuperiorJerarquico } from "@/features/evaluacion-desempeno/components/ciclos/dialogos-rectores"
import { DialogVerParticipante } from "@/features/evaluacion-desempeno/components/ciclos/dialog-ver-participante"
import { EstadoCicloBadge, EstadoEvaluacionBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"
import { DialogReasignarEvaluador } from "@/features/evaluacion-desempeno/components/evaluaciones/dialogos-evaluaciones"
import { accionEvaluador } from "@/features/evaluacion-desempeno/lib/rectores"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { desempenoCiclosRoute } from "@/router"

/**
 * Pestaña Ciclo de rectores (D.1.REC.1; informe, Sección 9): cabecera con el ciclo abierto y su estado, o el estado
 * vacío «No hay un ciclo de rectores abierto.» (D.1.REC.5). Solo la ve el Administrador territorial, que abre el
 * ciclo (D.1.REC.5), asigna el evaluador de rectores (D.1.REC.6) y el superior jerárquico (D.1.REC.7).
 */
export function CicloRectoresTab({ tabs }: { tabs: ReactNode }) {
  const { notify } = useNotify()
  const search = desempenoCiclosRoute.useSearch()
  const navigate = desempenoCiclosRoute.useNavigate()
  const estados = useLista("ED_ESTADO_EVALUACION")
  const usuarios = useUsuariosTerritorialesQuery()
  const actual = useCicloRectoresActualQuery()
  const ciclo = actual.data ?? null
  const params: RectoresParams = {
    buscar: search.buscar ?? "",
    estado: search.estadoEvaluacion ?? "",
    evaluador: search.evaluador ?? null,
    page: search.page,
    pageSize: search.pageSize,
  }
  const q = useRectoresQuery(ciclo?.id ?? null, params)
  const [abrir, setAbrir] = useState(false)
  const [evaluador, setEvaluador] = useState<{ evaluacion: EvaluacionRector | null } | null>(null)
  const [reasignar, setReasignar] = useState<EvaluacionRector | null>(null)
  const [superior, setSuperior] = useState(false)
  const [ver, setVer] = useState<number | null>(null)
  const paginar = (p: { page?: number; pageSize?: number }) => navigate({ search: (prev) => ({ ...prev, ...p }), replace: true })

  const columnas: ColumnDef<EvaluacionRector>[] = [
    { id: "rector", accessorKey: "rector", header: "Rector", meta: { label: "Rector" }, enableSorting: false },
    {
      id: "establecimiento",
      accessorKey: "establecimiento",
      header: "Establecimiento",
      meta: { label: "Establecimiento" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal [overflow-wrap:anywhere]">{row.original.establecimiento}</span>,
    },
    {
      id: "evaluador",
      accessorFn: (r) => r.evaluador ?? "",
      header: "Evaluador de rectores",
      meta: { label: "Evaluador de rectores" },
      enableSorting: false,
      cell: ({ row }) => row.original.evaluador ?? <span className="text-muted-foreground">Sin asignar</span>,
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado",
      meta: { label: "Estado" },
      enableSorting: false,
      cell: ({ row }) => <EstadoEvaluacionBadge estado={row.original.estado} />,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Acciones</span>,
      enableSorting: false,
      enableHiding: false,
      size: anchoAccionesFila(2),
      cell: ({ row }) => {
        const r = row.original
        const { reasignar: cambia, habilitada } = accionEvaluador(r)
        return (
          <AccionesFila
            etiqueta={`Acciones de la evaluación de ${r.rector}`}
            acciones={[
              { id: "ver", label: "Ver participante", icon: <EyeIcon />, onSelect: () => setVer(r.idEvaluacion) },
              {
                id: "evaluador",
                label: cambia ? "Reasignar evaluador" : "Asignar evaluador",
                icon: cambia ? <UserSwitchIcon /> : <PersonCheckIcon />,
                disabled: !habilitada,
                motivo: habilitada ? null : r.estado === "EXCLUIDA" ? "La evaluación está excluida del ciclo." : "La evaluación ya no está en curso.",
                onSelect: () => (cambia ? setReasignar(r) : setEvaluador({ evaluacion: r })),
              },
            ]}
          />
        )
      },
    },
  ]

  const { table } = useDataTable({
    columns: columnas,
    data: q.data?.rows ?? [],
    pageCount: q.data?.pageCount ?? 1,
    getRowId: (r) => String(r.idEvaluacion),
    pageIndex: params.page,
    pageSize: params.pageSize,
    goToPage: (page) => paginar({ page }),
    setPageSize: (pageSize) => paginar({ pageSize, page: 0 }),
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "desempeno-ciclo-rectores-column-visibility",
  })

  const hayFiltros = Boolean(params.buscar || params.estado || params.evaluador)
  const titulo = ciclo ? `Ciclos — Ciclo de rectores ${ciclo.anio}${ciclo.calendario !== "A" ? ` · calendario ${ciclo.calendario}` : ""}` : "Ciclos — Ciclo de rectores"

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle>
          <span className="flex flex-wrap items-center gap-3">
            {titulo}
            {ciclo ? <EstadoCicloBadge estado={ciclo.estado} /> : null}
          </span>
        </TableScreenTitle>
        <TableScreenTabs>{tabs}</TableScreenTabs>
        <TableScreenToolbar>
          {ciclo ? (
            <BuscadorFiltros
              id="desempeno-rectores-buscar"
              className="max-w-md sm:w-full"
              label="Buscar por rector o establecimiento"
              buscar={params.buscar}
              filtros={[
                { clave: "estado", label: "Estado", opciones: estados.opciones.filter((o) => o.value !== "ANULADA") },
                {
                  clave: "evaluador",
                  label: "Evaluador de rectores",
                  opciones: (usuarios.data ?? []).map((u) => ({ value: String(u.id), label: u.nombre })),
                },
              ]}
              valores={{ estado: params.estado, evaluador: params.evaluador ? String(params.evaluador) : "" }}
              onCambiar={({ buscar, valores }) =>
                navigate({
                  search: (prev) => ({
                    ...prev,
                    buscar: buscar || undefined,
                    estadoEvaluacion: (valores.estado || undefined) as EstadoEvaluacion | undefined,
                    evaluador: valores.evaluador ? Number(valores.evaluador) : undefined,
                    page: 0,
                  }),
                  replace: true,
                })
              }
            />
          ) : (
            <span />
          )}
          <TableScreenActions>
            <Button size="sm" variant="outline" color="neutral" disabled={!ciclo} onClick={() => setSuperior(true)}>
              <UserSwitchIcon data-icon="inline-start" />
              Asignar superior jerárquico
            </Button>
            <Button size="sm" variant="outline" color="neutral" disabled={!ciclo} onClick={() => setEvaluador({ evaluacion: null })}>
              <PersonCheckIcon data-icon="inline-start" />
              Asignar evaluador
            </Button>
            <Button size="sm" onClick={() => setAbrir(true)}>
              <ControlPointIcon data-icon="inline-start" />
              Abrir ciclo de rectores
            </Button>
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody>
        {actual.isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : actual.isError ? (
          <ErrorNoticeBanner error={actual.error} />
        ) : !ciclo ? (
          <div className="flex min-h-48 items-center justify-center rounded-lg border border-dashed border-border p-8 text-sm text-muted-foreground">
            No hay un ciclo de rectores abierto.
          </div>
        ) : (
          <>
            <DataTable
              table={table}
              isPending={q.isPending}
              isError={q.isError}
              onRetry={() => void q.refetch()}
              errorMessage={q.error ? getErrorMessage(q.error) : undefined}
              isRowMuted={(row) => row.original.estado === "EXCLUIDA"}
              emptyMessage={hayFiltros ? "No hay rectores para los filtros aplicados." : "El ciclo no tiene rectores."}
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
          </>
        )}
      </TableScreenBody>

      {abrir && (
        <DialogAbrirCicloRectores
          onClose={() => setAbrir(false)}
          onAbierto={() => {
            setAbrir(false)
            notify("Ciclo de rectores abierto. Asigne el evaluador de cada rector.", { variant: "success" })
          }}
        />
      )}
      {evaluador && ciclo && (
        <DialogEvaluadorRectores ciclo={ciclo} evaluacion={evaluador.evaluacion} onClose={() => setEvaluador(null)} />
      )}
      {reasignar && (
        <DialogReasignarEvaluador
          evaluacion={{ id: reasignar.idEvaluacion, tipoEvaluado: "RECTOR", funcionario: { nombre: reasignar.rector } }}
          onClose={() => setReasignar(null)}
          onHecho={(nombre) => {
            setReasignar(null)
            notify(`${nombre} es ahora el evaluador de ${reasignar.rector}.`, { variant: "success" })
          }}
        />
      )}
      {superior && ciclo && <DialogSuperiorJerarquico ciclo={ciclo} onClose={() => setSuperior(false)} />}
      {ver != null && ciclo && <DialogVerParticipante cicloId={ciclo.id} idEvaluacion={ver} onClose={() => setVer(null)} />}
    </>
  )
}
