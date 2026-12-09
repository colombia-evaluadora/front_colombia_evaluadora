"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { DataTable } from "@/components/data-table"
import { useDataTable } from "@/hooks/use-data-table"

import type { AvanceEtapa, CicloDetalle } from "@/features/evaluacion-desempeno/api/types"
import { EstadoEtapaBadge, EstadoEvaluacionBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"
import { rangoFechas } from "@/features/evaluacion-desempeno/lib/formato"

/**
 * Detalle del ciclo (D.1.CIC.5): avance por etapa (con los pendientes que calcula el back) y participantes por
 * estado. Solo cantidades: ni nombres ni calificaciones, aunque quien consulta sea el rector (Regla 3).
 */
export function AvanceCiclo({ ciclo }: { ciclo: CicloDetalle }) {
  const columnas: ColumnDef<AvanceEtapa>[] = [
    { id: "etapa", accessorKey: "nombre", header: "Etapa", meta: { label: "Etapa" }, enableSorting: false },
    {
      id: "fechas",
      accessorFn: (e) => e.inicio,
      header: "Fechas",
      meta: { label: "Fechas" },
      enableSorting: false,
      cell: ({ row }) => <span className="tabular-nums">{rangoFechas(row.original.inicio, row.original.fin)}</span>,
    },
    {
      id: "estado",
      accessorKey: "estado",
      header: "Estado",
      meta: { label: "Estado" },
      enableSorting: false,
      cell: ({ row }) => <EstadoEtapaBadge estado={row.original.estado} />,
    },
    {
      id: "pendientes",
      accessorFn: (e) => e.pendientes ?? -1,
      meta: { label: "Pendientes" },
      enableSorting: false,
      header: () => <span className="flex justify-center">Pendientes</span>,
      cell: ({ row }) => <span className="block text-center tabular-nums">{row.original.pendientes ?? "—"}</span>,
    },
  ]
  const { table } = useDataTable({
    columns: columnas,
    data: ciclo.etapas,
    pageCount: 1,
    getRowId: (e) => String(e.id),
    pageIndex: 0,
    pageSize: Math.max(ciclo.etapas.length, 1),
    goToPage: () => {},
    setPageSize: () => {},
    sorting: [],
    setSorting: () => {},
    columnVisibilityStorageKey: "desempeno-avance-ciclo-column-visibility",
  })

  return (
    <div className="flex flex-col gap-6">
      {/* El resumen va primero: es lo que se lee de un vistazo; la tabla de etapas es el detalle. Cada estado en su
          tarjeta, del mismo ancho, con la etiqueta de estado (color y texto, nunca solo color). */}
      <section className="flex flex-col gap-3" aria-labelledby="participantes-por-estado">
        <h2 id="participantes-por-estado" className="text-base font-semibold">
          Participantes por estado
        </h2>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {ciclo.porEstado.map((x) => (
            <div key={x.estado} className="flex flex-col-reverse items-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-center">
              <dt>
                <EstadoEvaluacionBadge estado={x.estado} />
              </dt>
              <dd className="text-2xl font-semibold tabular-nums">{x.cantidad}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="flex flex-col gap-3" aria-labelledby="avance-por-etapa">
        <h2 id="avance-por-etapa" className="text-base font-semibold">
          Avance por etapa
        </h2>
        <DataTable table={table} isPending={false} isError={false} onRetry={() => {}} emptyMessage="El cronograma del ciclo no tiene etapas." />
      </section>
    </div>
  )
}
