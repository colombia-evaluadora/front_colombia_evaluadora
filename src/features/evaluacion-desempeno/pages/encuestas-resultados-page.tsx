import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider } from "@/components/notice/notice-context"
import { BotonExportar } from "@/components/boton-exportar"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { InfoIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { paths } from "@/config/paths"
import { exportarCsv } from "@/lib/csv"

import { useResultadosEncuestaQuery, type ResultadoEncuesta, type RespuestaEncuesta } from "@/features/evaluacion-desempeno/api/instrumentos"
import { useFichaQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { fecha } from "@/features/evaluacion-desempeno/lib/formato"
import { desempenoEncuestasResultadosRoute } from "@/router"

const RESPUESTAS: RespuestaEncuesta[] = ["SIEMPRE", "CASI_SIEMPRE", "A_VECES", "NUNCA"]
const PESTANAS = [
  { id: "ESTUDIANTES", label: "Estudiantes" },
  { id: "ACUDIENTES", label: "Acudientes" },
] as const

/**
 * Resultados de las encuestas (D.7.ENC.5 y 5a; Regla 35): solo porcentajes por afirmación y con 5 o más respuestas;
 * con menos, reservado y sin la cantidad. Nunca respuestas individuales ni comentarios.
 */
export function EncuestasResultadosPage() {
  const { id } = desempenoEncuestasResultadosRoute.useParams()
  const evaluacionId = Number(id)
  const ficha = useFichaQuery(evaluacionId)
  const q = useResultadosEncuestaQuery(evaluacionId)
  const navigate = useNavigate()
  const [pestana, setPestana] = useState<"ESTUDIANTES" | "ACUDIENTES">("ESTUDIANTES")
  const etiquetas = useLista("ED_RESPUESTA_ENCUESTA")
  const actual = q.data?.find((r) => r.dirigidaA === pestana)
  const volver = () => navigate({ to: paths.app.desempenoEvaluacionDetalle.getHref(evaluacionId), search: { pestana: "evidencias" } })

  const exportar = () =>
    exportarCsv(
      `encuesta-${pestana.toLowerCase()}.csv`,
      ["Afirmación", ...RESPUESTAS.map((r) => etiquetas.etiqueta(r))],
      (actual?.afirmaciones ?? []).map((a) => [a.afirmacion, ...RESPUESTAS.map((r) => `${a.porcentajes[r] ?? 0} %`)]),
    )

  return (
    <NoticeProvider>
      <TableScreen>
        <TableScreenHeader>
          <TableScreenTitle
            ruta="Ficha de la evaluación"
            onVolver={volver}
            action={<BotonExportar disabled={!actual || actual.reservado || !actual.aplicada} onClick={exportar} />}
          >
            Encuestas{ficha.data ? ` — ${ficha.data.evaluado.nombre}` : ""}
          </TableScreenTitle>
        </TableScreenHeader>
        <TableScreenTabs>
          <Tabs value={pestana} onValueChange={(v) => setPestana(v as typeof pestana)}>
            <TabsList>
              {PESTANAS.map((p) => (
                <TabsTrigger key={p.id} value={p.id}>
                  {p.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </TableScreenTabs>
        <TableScreenBody className="flex flex-col gap-5">
          {q.isError ? <ErrorNoticeBanner error={q.error} /> : null}
          {q.isPending ? <Skeleton className="h-64 w-full" /> : actual ? <Resultado r={actual} etiqueta={etiquetas.etiqueta} /> : null}
        </TableScreenBody>
      </TableScreen>
    </NoticeProvider>
  )
}

function Resultado({ r, etiqueta }: { r: ResultadoEncuesta; etiqueta: (v: string) => string }) {
  if (!r.aplicada)
    return (
      <Alert>
        <InfoIcon aria-hidden="true" />
        <AlertDescription>No se ha aplicado una encuesta a este grupo de destinatarios.</AlertDescription>
      </Alert>
    )
  if (r.reservado)
    return (
      <Alert>
        <InfoIcon aria-hidden="true" />
        <AlertDescription>Resultados reservados: la encuesta tiene menos de 5 respuestas.</AlertDescription>
      </Alert>
    )
  return (
    <>
      <dl className="flex flex-wrap gap-8">
        <div>
          <dt className="text-sm text-muted-foreground">Respuestas</dt>
          <dd className="text-lg font-bold tabular-nums">
            {r.respuestas} de {r.destinatarios}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Cierre</dt>
          <dd className="text-lg font-bold tabular-nums">{fecha(r.cierra)}</dd>
        </div>
      </dl>
      <Table aria-label="Porcentaje de cada respuesta por afirmación">
        <TableHeader>
          <TableRow>
            <TableHead>Afirmación</TableHead>
            {RESPUESTAS.map((v) => (
              <TableHead key={v} className="text-center">
                {etiqueta(v)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {r.afirmaciones.map((a) => (
            <TableRow key={a.id}>
              <TableCell className="whitespace-normal">{a.afirmacion}</TableCell>
              {RESPUESTAS.map((v) => (
                <TableCell key={v} className="text-center tabular-nums">
                  {a.porcentajes[v] ?? 0} %
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  )
}
