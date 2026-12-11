import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { useContextoDesempenoQuery } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import type { PestanaRecursos } from "@/features/evaluacion-desempeno/api/schema"
import { RecursosTab } from "@/features/evaluacion-desempeno/components/recursos/recursos-tab"
import { SolicitudesTab } from "@/features/evaluacion-desempeno/components/recursos/solicitudes-tab"
import { SelectorFuncionMock } from "@/features/evaluacion-desempeno/components/selector-funcion-mock"
import { desempenoRecursosSolicitudesRoute } from "@/router"

const PESTANAS: { value: PestanaRecursos; label: string }[] = [
  { value: "recursos", label: "Recursos" },
  { value: "solicitudes", label: "Solicitudes sobre el evaluador" },
]

/**
 * Recursos y solicitudes sobre el evaluador (D.3; informe, Reglas 19 y 20). Dos pestañas en la URL: los recursos
 * (reposición y apelación, con la valoración ajustada y sus versiones) y las solicitudes sobre el evaluador
 * (impedimento y recusación). Lo que ve cada persona lo decide el back según su función en cada evaluación; ninguna
 * lista lleva calificaciones (Regla 3).
 */
export function RecursosSolicitudesPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <SelectorFuncionMock />
        <RecursosSolicitudesContent />
      </TableScreen>
    </NoticeProvider>
  )
}

function RecursosSolicitudesContent() {
  const search = desempenoRecursosSolicitudesRoute.useSearch()
  const navigate = desempenoRecursosSolicitudesRoute.useNavigate()
  const contexto = useContextoDesempenoQuery()
  const pestana: PestanaRecursos = search.pestana ?? "recursos"

  const tabs = (
    <Tabs value={pestana} onValueChange={(v) => navigate({ search: { pestana: v as PestanaRecursos, page: 0, pageSize: search.pageSize }, replace: true })}>
      <TabsList className="border-b-0" aria-label="Recursos y solicitudes">
        {PESTANAS.map((p) => (
          <TabsTrigger key={p.value} value={p.value}>
            {p.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )

  if (!contexto.data) {
    return (
      <>
        <TableScreenHeader>
          <TableScreenTitle>Recursos y solicitudes</TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>{contexto.isError ? <ErrorNoticeBanner error={contexto.error} /> : <Skeleton className="h-96 w-full" />}</TableScreenBody>
      </>
    )
  }
  if (pestana === "recursos") return <RecursosTab tabs={tabs} />
  const c = contexto.data
  const esEvaluador = c.esEvaluador || c.esEvaluadorRectores
  // La columna Evaluador no se muestra cuando quien consulta es el evaluador (D.3.SOL.3).
  const verEvaluador = !esEvaluador || c.esSuperiorJerarquico
  return <SolicitudesTab tabs={tabs} verEvaluador={verEvaluador} esEvaluador={esEvaluador} />
}
