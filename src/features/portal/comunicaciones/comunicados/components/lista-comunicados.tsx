import { Pagination } from "@/components/pagination"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHeader, TableRow, TableHead } from "@/components/ui/table"
import { TableSortableHeader, type TableSort } from "@/components/table-sort-header"
import { cn } from "@/lib/utils"
import { getErrorMessage } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import type { PaginaComunicados } from "@/features/comunicaciones/comunicados/api/comunicados-gestion"
import { fechaCorta } from "@/features/portal/comunicaciones/comunicados/utils/comunicados"

type Orden = "fecha" | "titulo" | "publicadoPor"

interface Props {
  pagina: PaginaComunicados | undefined
  isPending: boolean
  error: unknown
  onRetry: () => void
  vacio: string
  seleccionado: number | undefined
  onSeleccionar: (id: number) => void
  sort: TableSort<Orden>
  onSort: (sort: TableSort<Orden>) => void
  pageIndex: number
  pageSize: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
}

/** Título, De y Fecha; el ● marca los no leídos y el seleccionado queda resaltado. */
export function ListaComunicados(p: Props) {
  if (p.isPending) return <Skeleton className="h-48 w-full" />
  if (p.error) {
    return (
      <div className="space-y-2 text-sm">
        <p className="text-muted-foreground">{getErrorMessage(p.error)}</p>
        <Button size="sm" variant="outline" color="neutral" onClick={p.onRetry}>
          Reintentar
        </Button>
      </div>
    )
  }
  const items = p.pagina?.items ?? []
  if (items.length === 0) return <p className="text-sm text-muted-foreground">{p.vacio}</p>
  const total = p.pagina?.totalCount ?? items.length
  const pageCount = Math.max(1, p.pagina?.pageCount ?? 1)

  return (
    <div className="min-w-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-6">
              <span className="sr-only">Lectura</span>
            </TableHead>
            <TableHead>
              <TableSortableHeader title="Título" sortKey="titulo" sort={p.sort} onSortChange={p.onSort} />
            </TableHead>
            <TableHead>
              <TableSortableHeader title="De" sortKey="publicadoPor" sort={p.sort} onSortChange={p.onSort} />
            </TableHead>
            <TableHead>
              <TableSortableHeader title="Fecha" sortKey="fecha" sort={p.sort} onSortChange={p.onSort} />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((c) => {
            const noLeido = c.leido === false
            return (
              <TableRow key={c.id} data-state={c.id === p.seleccionado ? "selected" : undefined}>
                <TableCell className="w-6">
                  {noLeido && <span role="img" aria-label="No leído" className="block size-2 rounded-full bg-primary" />}
                </TableCell>
                <TableCell className="whitespace-normal [overflow-wrap:anywhere]">
                  <button
                    type="button"
                    aria-current={c.id === p.seleccionado ? "true" : undefined}
                    onClick={() => p.onSeleccionar(c.id)}
                    className={cn("text-left hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none", noLeido && "font-semibold")}
                  >
                    {c.titulo}
                  </button>
                </TableCell>
                <TableCell>{c.publicadoPor}</TableCell>
                <TableCell className="tabular-nums">{fechaCorta(c.publicarEn)}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      <Pagination
        pageIndex={p.pageIndex}
        pageCount={pageCount}
        canPrev={p.pageIndex > 0}
        canNext={p.pageIndex + 1 < pageCount}
        totalCount={total}
        pageSize={p.pageSize}
        onPageChange={p.onPage}
        onPageSizeChange={p.onPageSize}
        unidad="comunicados"
      />
    </div>
  )
}
