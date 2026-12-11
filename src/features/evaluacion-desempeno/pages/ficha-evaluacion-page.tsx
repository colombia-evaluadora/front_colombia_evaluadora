import { useNavigate } from "@tanstack/react-router"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeOutlet, NoticeProvider } from "@/components/notice/notice-context"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { paths } from "@/config/paths"

import { useFichaQuery } from "@/features/evaluacion-desempeno/api/query/use-evaluaciones-query"
import type { PestanaFichaUrl } from "@/features/evaluacion-desempeno/api/schema"
import type { FichaEvaluacion, PestanaFicha } from "@/features/evaluacion-desempeno/api/types"
import { EstadoEvaluacionBadge } from "@/features/evaluacion-desempeno/components/ciclos/estados"
import { PESTANAS_FICHA, pestanaDeUrl } from "@/features/evaluacion-desempeno/components/ficha/mapa-pestanas"
import { SelectorFuncionMock } from "@/features/evaluacion-desempeno/components/selector-funcion-mock"
import { useLista } from "@/features/evaluacion-desempeno/hooks/use-lista"
import { desempenoEvaluacionDetalleRoute } from "@/router"

/**
 * Ficha de la evaluación (D.2.FIC; informe, Secciones 10 a 12). Las pestañas las decide el back según la función de
 * la persona en el caso y el estado (`pestanas`); cada una se dibuja con su componente de `PESTANAS_FICHA`. La misma
 * ficha la ven el evaluador, el apoyo y el superior jerárquico; Mi evaluación (fase 4) la reusa con la función evaluado.
 */
export function FichaEvaluacionPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <SelectorFuncionMock />
        <FichaContent />
      </TableScreen>
    </NoticeProvider>
  )
}

function FichaContent() {
  const { id } = desempenoEvaluacionDetalleRoute.useParams()
  const navigate = useNavigate()
  const q = useFichaQuery(Number(id))
  const volver = () => navigate({ to: paths.app.desempenoEvaluaciones.getHref(), search: { page: 0, pageSize: 50 } })

  if (!q.data) {
    return (
      <>
        <TableScreenHeader>
          <TableScreenTitle ruta="Evaluaciones" onVolver={volver}>
            Ficha de la evaluación
          </TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>{q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-96 w-full" />}</TableScreenBody>
      </>
    )
  }
  return <Ficha ficha={q.data} volver={volver} />
}

function Ficha({ ficha, volver }: { ficha: FichaEvaluacion; volver: () => void }) {
  const search = desempenoEvaluacionDetalleRoute.useSearch()
  const navigate = desempenoEvaluacionDetalleRoute.useNavigate()
  const tipos = useLista("ED_TIPO_EVALUADO")
  const pestana = pestanaDeUrl(search.pestana, ficha.pestanas)
  const { Componente } = PESTANAS_FICHA[pestana]

  return (
    <>
      <TableScreenHeader>
        <TableScreenTitle ruta="Evaluaciones" onVolver={volver}>
          <span className="flex flex-wrap items-center gap-3">
            {ficha.evaluado.nombre} · {tipos.etiqueta(ficha.evaluado.tipoEvaluado)} · Ciclo {ficha.ciclo}
            <EstadoEvaluacionBadge estado={ficha.estado} />
          </span>
        </TableScreenTitle>
        <TableScreenTabs>
          <Tabs
            value={pestana}
            onValueChange={(v) => navigate({ search: { pestana: PESTANAS_FICHA[v as PestanaFicha].url as PestanaFichaUrl }, replace: true })}
          >
            <TabsList className="border-b-0" aria-label="Secciones de la ficha">
              {ficha.pestanas.map((p) => (
                <TabsTrigger key={p} value={p}>
                  {PESTANAS_FICHA[p].etiqueta}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </TableScreenTabs>
        <NoticeOutlet className="mx-(--screen-spacing) mt-4" />
      </TableScreenHeader>
      <TableScreenBody>
        <Componente key={pestana} ficha={ficha} />
      </TableScreenBody>
    </>
  )
}
