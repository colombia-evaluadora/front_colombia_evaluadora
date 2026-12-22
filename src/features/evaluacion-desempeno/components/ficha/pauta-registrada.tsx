import { FichaDatos } from "@/components/ficha-datos"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

import { usePautasQuery } from "@/features/evaluacion-desempeno/api/instrumentos"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"

/** Lo que registró la pauta de observación (D.7.OBS.1) de una evidencia. Sin pauta (la evidencia se aportó a mano), nada. */
export function PautaRegistrada({ evaluacionId, evidenciaId }: { evaluacionId: number; evidenciaId: number }) {
  const q = usePautasQuery(evaluacionId)
  const resultados = useLista("ED_RESULTADO_PAUTA")
  if (q.isError) return <ErrorNoticeBanner error={q.error} />
  if (q.isPending) return <Skeleton className="h-40 w-full" />
  const pauta = q.data.find((p) => p.fkEvidencia === evidenciaId)
  if (!pauta) return null

  return (
    <section className="flex flex-col gap-3" aria-label="Pauta de observación de clase">
      <h3 className="text-base font-semibold">Pauta de observación de clase</h3>
      <FichaDatos
        datos={[
          { etiqueta: "Grupo", valor: pauta.grupo },
          { etiqueta: "Área", valor: pauta.area },
          { etiqueta: "Observador", valor: pauta.observador, ancho: true },
        ]}
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Criterio</TableHead>
            <TableHead>Resultado</TableHead>
            <TableHead>Comentario</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pauta.resultados.map((r) => (
            <TableRow key={r.criterio}>
              <TableCell className="whitespace-normal">{r.criterio}</TableCell>
              <TableCell className="whitespace-normal">{resultados.etiqueta(r.resultado)}</TableCell>
              <TableCell className="whitespace-normal [overflow-wrap:anywhere]">{r.comentario || "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <FichaDatos datos={[{ etiqueta: "Observaciones generales", valor: pauta.observaciones || "—", ancho: true }]} />
    </section>
  )
}
