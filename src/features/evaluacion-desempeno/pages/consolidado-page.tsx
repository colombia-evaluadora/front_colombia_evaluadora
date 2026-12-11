import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { InfoIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { useContextoDesempenoQuery } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import type { PestanaConsolidado } from "@/features/evaluacion-desempeno/api/schema"
import { AvanceConsolidadoTab } from "@/features/evaluacion-desempeno/components/consolidado/avance-tab"
import { ResultadosConsolidadoTab } from "@/features/evaluacion-desempeno/components/consolidado/resultados-tab"
import { SelectorFuncionMock } from "@/features/evaluacion-desempeno/components/selector-funcion-mock"
import { desempenoConsolidadoRoute } from "@/router"

const PESTANAS: { value: PestanaConsolidado; label: string }[] = [
  { value: "avance", label: "Avance" },
  { value: "resultados", label: "Resultados agregados" },
]

/**
 * Consolidado (D.4; informe, Reglas 11 y 31). Lo consultan el Administrador del establecimiento (el suyo) y los roles
 * territoriales (los de su alcance); el back decide el alcance. Avance: cantidades por estado, nunca nombres.
 * Resultados agregados: solo En firme, con las celdas que el back reserva. La pestaña y los filtros viven en la URL.
 */
export function ConsolidadoPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <SelectorFuncionMock />
        <ConsolidadoContent />
      </TableScreen>
    </NoticeProvider>
  )
}

function ConsolidadoContent() {
  const search = desempenoConsolidadoRoute.useSearch()
  const navigate = desempenoConsolidadoRoute.useNavigate()
  const contexto = useContextoDesempenoQuery()
  const pestana: PestanaConsolidado = search.pestana ?? "avance"

  const tabs = (
    <Tabs
      value={pestana}
      onValueChange={(v) => navigate({ search: (prev) => ({ ...prev, pestana: v as PestanaConsolidado, page: 0 }), replace: true })}
    >
      <TabsList className="border-b-0" aria-label="Consolidado">
        {PESTANAS.map((p) => (
          <TabsTrigger key={p.value} value={p.value}>
            {p.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )

  if (!contexto.data || !contexto.data.puedeVerConsolidado) {
    return (
      <>
        <TableScreenHeader>
          <TableScreenTitle>Consolidado</TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>
          {contexto.isError ? (
            <ErrorNoticeBanner error={contexto.error} />
          ) : contexto.data ? (
            <Alert>
              <InfoIcon aria-hidden="true" />
              <AlertDescription>El consolidado lo consultan el Administrador del establecimiento y los roles territoriales.</AlertDescription>
            </Alert>
          ) : (
            <Skeleton className="h-96 w-full" />
          )}
        </TableScreenBody>
      </>
    )
  }
  return pestana === "resultados" ? <ResultadosConsolidadoTab tabs={tabs} /> : <AvanceConsolidadoTab tabs={tabs} />
}
