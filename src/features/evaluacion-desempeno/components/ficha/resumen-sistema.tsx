import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { useResumenesSistemaQuery } from "@/features/evaluacion-desempeno/api/query/use-evidencia-sistema-query"
import type { IndicadorSistema } from "@/features/evaluacion-desempeno/api/types"

/** Indicador · Valor del resumen de Seguimiento de la enseñanza (D.7.SIS.1). */
export function TablaIndicadores({ indicadores }: { indicadores: readonly IndicadorSistema[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Indicador</TableHead>
          <TableHead className="text-center">Valor</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {indicadores.map((i) => (
          <TableRow key={i.id}>
            <TableCell>{i.indicador}</TableCell>
            <TableCell className="text-center tabular-nums">{i.valor == null ? "—" : i.unidad === "PORCENTAJE" ? `${i.valor} %` : i.valor}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** El resumen que el evaluado adjuntó, como estaba ese día. Si la evidencia se aportó a mano, nada. */
export function ResumenSistemaAdjuntado({ evaluacionId, evidenciaId }: { evaluacionId: number; evidenciaId: number }) {
  const q = useResumenesSistemaQuery(evaluacionId)
  if (q.isError) return <ErrorNoticeBanner error={q.error} />
  if (q.isPending) return <Skeleton className="h-40 w-full" />
  const resumen = q.data.find((r) => r.fkEvidencia === evidenciaId)
  if (!resumen) return null

  return (
    <section className="flex flex-col gap-3" aria-label="Resumen de Seguimiento de la enseñanza">
      <h3 className="text-base font-semibold">Resumen de Seguimiento de la enseñanza · {resumen.periodo}</h3>
      <TablaIndicadores indicadores={resumen.indicadores} />
    </section>
  )
}
