"use no memo"

import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import type { ColumnDef } from "@tanstack/react-table"

import { DataTable, DataTableViewOptions } from "@/components/data-table"
import {
  TableScreen,
  TableScreenActions,
  TableScreenBody,
  TableScreenHeader,
  TableScreenTitle,
  TableScreenToolbar,
} from "@/components/layout/table-screen"
import { NoticeProvider, useNotify } from "@/components/notice/notice-context"
import { Pagination } from "@/components/pagination"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ControlPointIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { useDataTable } from "@/hooks/use-data-table"

import { useEncuestasCicloQuery, type EncuestaCiclo } from "@/features/evaluacion-desempeno/api/instrumentos"
import { useCiclosQuery } from "@/features/evaluacion-desempeno/api/query/use-ciclos-query"
import { BuscadorFiltros } from "@/features/evaluacion-desempeno/components/buscador-filtros"
import { DialogAplicarEncuesta } from "@/features/evaluacion-desempeno/components/ciclos/dialog-aplicar-encuesta"
import { SelectorFuncionMock } from "@/features/evaluacion-desempeno/components/selector-funcion-mock"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"
import { desempenoEncuestasCicloRoute } from "@/router"

const ESTADOS = [
  { value: "ABIERTO", label: "Abierto" },
  { value: "CERRADO", label: "Cerrado" },
]

/**
 * Encuestas del ciclo (D.7.ENC.1; informe §2.1): las aplica el Administrador del establecimiento con las encuestas del
 * protocolo. Solo cuántas personas respondieron, nunca quién ni qué; la marca «Menos de 5 respuestas» va bajo el nombre.
 */
export function EncuestasCicloPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <SelectorFuncionMock />
        <EncuestasCicloContent />
      </TableScreen>
    </NoticeProvider>
  )
}

function EncuestasCicloContent() {
  const { notify } = useNotify()
  const navigate = useNavigate()
  const search = desempenoEncuestasCicloRoute.useSearch()
  const nav = desempenoEncuestasCicloRoute.useNavigate()
  const ciclos = useCiclosQuery({ buscar: "", anio: null, calendario: "", estado: "", page: 0, pageSize: 50 })
  const lista = ciclos.data?.rows ?? []
  const ciclo = lista.find((c) => c.id === search.ciclo) ?? lista[0] ?? null
  const params = { buscar: search.buscar ?? "", estado: search.estado ?? "", page: search.page, pageSize: search.pageSize } as const
  const q = useEncuestasCicloQuery(ciclo?.id ?? null, params)
  const dirigida = useLista("ED_DESTINATARIO_ENCUESTA")
  const [aplicar, setAplicar] = useState(false)

  const columnas: ColumnDef<EncuestaCiclo>[] = [
    {
      id: "encuesta",
      accessorKey: "encuesta",
      header: "Encuesta",
      meta: { label: "Encuesta", tarjeta: "titulo" },
      enableSorting: false,
      cell: ({ row }) => (
        <span className="flex flex-col items-start gap-1">
          {row.original.encuesta}
          {row.original.menosDeCinco ? (
            <Badge variant="soft" color="warning">
              Menos de 5 respuestas
            </Badge>
          ) : null}
        </span>
      ),
    },
    {
      id: "dirigidaA",
      accessorFn: (e) => dirigida.etiqueta(e.dirigidaA),
      header: "Dirigida a",
      meta: { label: "Dirigida a" },
      enableSorting: false,
      cell: ({ row }) => <span className="whitespace-normal">{dirigida.etiqueta(row.original.dirigidaA)}</span>,
    },
    { id: "docente", accessorKey: "docente", header: "Docente evaluado", meta: { label: "Docente evaluado" }, enableSorting: false },
    {
      id: "abre",
      accessorKey: "abre",
      header: "Abre",
      meta: { label: "Abre" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.abre)}</span>,
    },
    {
      id: "cierra",
      accessorKey: "cierra",
      header: "Cierra",
      meta: { label: "Cierra" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{fecha(row.original.cierra)}</span>,
    },
    {
      id: "respuestas",
      accessorKey: "respuestas",
      header: () => <span className="flex justify-center">Respuestas</span>,
      meta: { label: "Respuestas" },
      enableSorting: false,
      cell: ({ row }) => (
        <span className="block text-center tabular-nums">
          {row.original.respuestas} de {row.original.destinatarios}
        </span>
      ),
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado",
      meta: { label: "Estado" },
      enableSorting: false,
      cell: ({ row }) =>
        row.original.estado === "ABIERTO" ? (
          <Badge variant="soft" color="success">
            Abierto
          </Badge>
        ) : (
          <Badge variant="soft" color="muted">
            Cerrado
          </Badge>
        ),
    },
  ]

  const { table } = useDataTable({
    data: q.data?.rows ?? [],
    columns: columnas,
    pageCount: q.data?.pageCount ?? 1,
    getRowId: (e) => String(e.id),
    pageIndex: params.page,
    pageSize: params.pageSize,
    goToPage: (page: number) => nav({ search: (prev) => ({ ...prev, page }), replace: true }),
    setPageSize: (pageSize: number) => nav({ search: (prev) => ({ ...prev, pageSize, page: 0 }), replace: true }),
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "desempeno-encuestas-ciclo-columnas",
  })

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle ruta="Ciclos" onVolver={() => navigate({ to: paths.app.desempenoCiclos.getHref() })}>
          Encuestas del ciclo {ciclo?.anio ?? ""}
        </TableScreenTitle>
        <TableScreenToolbar>
          <BuscadorFiltros
            id="desempeno-encuestas-buscar"
            label="Buscar por docente evaluado"
            buscar={params.buscar}
            filtros={[
              { clave: "ciclo", label: "Ciclo", opciones: lista.map((c) => ({ value: String(c.id), label: `${c.anio} · ${c.calendario}` })) },
              { clave: "estado", label: "Estado", opciones: ESTADOS },
            ]}
            valores={{ ciclo: ciclo ? String(ciclo.id) : "", estado: params.estado }}
            onCambiar={({ buscar, valores }) =>
              nav({
                search: (prev) => ({
                  ...prev,
                  buscar: buscar || undefined,
                  ciclo: valores.ciclo ? Number(valores.ciclo) : undefined,
                  estado: (valores.estado || undefined) as "ABIERTO" | "CERRADO" | undefined,
                  page: 0,
                }),
                replace: true,
              })
            }
          />
          <TableScreenActions>
            <Button size="sm" disabled={!ciclo || ciclo.estado !== "ABIERTO"} onClick={() => setAplicar(true)}>
              <ControlPointIcon data-icon="inline-start" />
              Aplicar encuesta
            </Button>
          </TableScreenActions>
        </TableScreenToolbar>
      </TableScreenHeader>
      <TableScreenBody className="flex flex-col gap-4">
        <DataTable
          table={table}
          isPending={ciclos.isPending || (q.isPending && Boolean(ciclo))}
          isError={ciclos.isError || q.isError}
          onRetry={() => void (ciclos.isError ? ciclos : q).refetch()}
          emptyMessage={ciclo ? "No se han aplicado encuestas en este ciclo." : "El establecimiento no tiene ciclos."}
        />
        <Pagination
          pageIndex={params.page}
          pageCount={q.data?.pageCount ?? 1}
          canPrev={params.page > 0}
          canNext={params.page < (q.data?.pageCount ?? 1) - 1}
          onPageChange={(page) => nav({ search: (prev) => ({ ...prev, page }), replace: true })}
          totalCount={q.data?.totalCount ?? 0}
          pageSize={params.pageSize}
          onPageSizeChange={(pageSize) => nav({ search: (prev) => ({ ...prev, pageSize, page: 0 }), replace: true })}
          viewOptions={<DataTableViewOptions table={table} />}
        />
      </TableScreenBody>
      {aplicar && ciclo ? (
        <DialogAplicarEncuesta
          cicloId={ciclo.id}
          onClose={() => setAplicar(false)}
          onHecho={(n) => {
            setAplicar(false)
            notify(n === 1 ? "Encuesta aplicada. Los destinatarios recibieron el aviso." : `Se aplicaron ${n} encuestas. Los destinatarios recibieron el aviso.`, {
              variant: "success",
            })
          }}
        />
      ) : null}
    </>
  )
}
