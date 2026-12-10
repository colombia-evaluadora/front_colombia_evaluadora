"use no memo"

import type { ColumnDef } from "@tanstack/react-table"

import { DataTable, DataTableColumnHeader, DataTableViewOptions } from "@/components/data-table"
import { TituloConAyuda } from "@/components/titulo-con-ayuda"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FileDownloadOutlinedIcon } from "@/components/ui/icons"
import { useDataTable } from "@/hooks/use-data-table"
import { TablePaginationProvider, useTablePagination } from "@/hooks/use-table-pagination"
import { getErrorMessage } from "@/lib/api-client"
import { exportarCsv, nombreArchivoSeguro } from "@/lib/csv"
import { useParticipacionQuery } from "@/features/comunicaciones/procesos/api/procesos"
import type { EleccionProceso, ParticipacionEleccion } from "@/features/comunicaciones/procesos/api/procesos"

type Grado = ParticipacionEleccion["grados"][number]

const pct = (participaron: number, habilitados: number) =>
  habilitados ? `${((participaron / habilitados) * 100).toLocaleString("es-CO", { maximumFractionDigits: 1 })} %` : "—"

const numero = (titulo: string, valor: (g: Grado) => number | string, id: string): ColumnDef<Grado> => ({
  id,
  accessorFn: valor,
  meta: { label: titulo },
  header: ({ column }) => <DataTableColumnHeader column={column} title={titulo} className="justify-center" />,
  cell: ({ row }) => <div className="text-center tabular-nums">{valor(row.original)}</div>,
})

const COLUMNAS: ColumnDef<Grado>[] = [
  {
    id: "grado",
    accessorKey: "grado",
    meta: { label: "Grado" },
    header: ({ column }) => <DataTableColumnHeader column={column} title="Grado" />,
    cell: ({ row }) => <span className="font-semibold">{row.original.grado}</span>,
  },
  numero("Habilitados", (g) => g.habilitados, "habilitados"),
  numero("Han participado", (g) => g.participaron, "participaron"),
  numero("Participación %", (g) => pct(g.participaron, g.habilitados), "porcentaje"),
]

function Kpi({ valor, etiqueta }: { valor: number | string; etiqueta: string }) {
  return (
    <div className="flex flex-col rounded-lg border p-3">
      <span className="text-2xl font-semibold tabular-nums">{valor}</span>
      <span className="text-xs text-muted-foreground">{etiqueta}</span>
    </div>
  )
}

/**
 * M.4.VOT.2 Participación (solo lectura): Responsable de escrutinio, Administrador del proceso o del
 * establecimiento, con la votación abierta. Regla 5: solo cuántos participaron, nunca por quién; el servidor
 * fusiona los grados pequeños para que no se pueda inferir quién votó.
 */
export function ParticipacionPanel({ e }: { e: EleccionProceso }) {
  return (
    <TablePaginationProvider defaultPageSize={50}>
      <Contenido e={e} />
    </TablePaginationProvider>
  )
}

function Contenido({ e }: { e: EleccionProceso }) {
  const q = useParticipacionQuery(e.id)
  const paginacion = useTablePagination()
  const p = q.data?.[0]
  const grados = p?.grados ?? []
  const { table } = useDataTable({
    columns: COLUMNAS,
    data: grados,
    pageCount: 1,
    getRowId: (g) => g.grado,
    ...paginacion,
    pageIndex: 0,
    columnVisibilityStorageKey: "procesos-participacion-column-visibility",
  })

  const exportar = () => {
    const visibles = table.getVisibleLeafColumns()
    exportarCsv(
      `${nombreArchivoSeguro(`participacion-${e.nombre}`)}.csv`,
      visibles.map((c) => (c.columnDef.meta as { label?: string } | undefined)?.label ?? c.id),
      table.getRowModel().rows.map((r) => visibles.map((c) => r.getValue(c.id) as string | number)),
    )
  }

  return (
    <section aria-label="Participación" className="flex flex-col gap-4 pt-2">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">
          <TituloConAyuda
            titulo={`Participación · ${e.nombre}`}
            ayuda="Muestra solo cuántas personas habilitadas han participado. Mientras la votación está abierta no se muestran conteos por candidato (Regla 5)."
          />
        </h2>
        <Badge variant="soft" color="success">Votación abierta</Badge>
      </div>
      {q.isError && <p className="text-sm text-red">{getErrorMessage(q.error)}</p>}
      {p && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Kpi valor={p.habilitados} etiqueta="Habilitados" />
          <Kpi valor={p.participaron} etiqueta="Han participado" />
          <Kpi valor={pct(p.participaron, p.habilitados)} etiqueta="Participación %" />
          <Kpi valor={p.habilitados - p.participaron} etiqueta="Aún no participan" />
          <Kpi valor={p.enLinea} etiqueta="En línea" />
          <Kpi valor={p.enPuesto ?? "—"} etiqueta="En puesto de votación" />
        </div>
      )}
      <div className="flex flex-wrap items-end justify-end gap-2">
        <DataTableViewOptions table={table} />
        <Button variant="outline" color="neutral" disabled={!grados.length} onClick={exportar}>
          <FileDownloadOutlinedIcon data-icon="inline-start" /> Exportar
        </Button>
      </div>
      <DataTable
        table={table}
        isPending={q.isPending}
        isError={q.isError}
        onRetry={() => void q.refetch()}
        emptyMessage="Aún no hay personas habilitadas en la urna."
      />
    </section>
  )
}
