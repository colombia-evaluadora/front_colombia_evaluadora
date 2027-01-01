import { TableScreen, TableScreenBody } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { InfoIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { EncabezadoConfiguracion } from "@/features/gestion-estudiantil/configuracion/components/encabezado-configuracion"
import { useContextoDesempenoQuery } from "@/features/evaluacion-desempeno/api/query/use-configuracion-query"
import type { PestanaConfiguracion } from "@/features/evaluacion-desempeno/api/schema"
import { CronogramaTab } from "@/features/evaluacion-desempeno/components/configuracion/cronograma-tab"
import { ParametrosTab } from "@/features/evaluacion-desempeno/components/configuracion/parametros-tab"
import { ProtocolosTab } from "@/features/evaluacion-desempeno/components/configuracion/protocolos-tab"
import { SelectorFuncionMock } from "@/features/evaluacion-desempeno/components/selector-funcion-mock"
import { desempenoConfiguracionRoute } from "@/router"

const PESTANAS: { value: PestanaConfiguracion; label: string }[] = [
  { value: "protocolos", label: "Protocolo de evaluación" },
  { value: "cronograma", label: "Cronograma del ciclo" },
  { value: "parametros", label: "Parámetros" },
]

/**
 * Configuración de Evaluación del Desempeño (D.5; informe, Sección 8): protocolo, cronograma del ciclo y parámetros
 * de la instalación. La edita el Administrador territorial; quien no la edita la ve en consulta, con los botones
 * deshabilitados. La pestaña vive en la URL.
 */
export function ConfiguracionDesempenoPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <SelectorFuncionMock />
        <ConfiguracionContent />
      </TableScreen>
    </NoticeProvider>
  )
}

function ConfiguracionContent() {
  const search = desempenoConfiguracionRoute.useSearch()
  const navigate = desempenoConfiguracionRoute.useNavigate()
  const contexto = useContextoDesempenoQuery()
  const pestana = search.pestana ?? "protocolos"

  const tabs = (
    <Tabs
      value={pestana}
      onValueChange={(v) => navigate({ search: { pestana: v as PestanaConfiguracion, page: 0, pageSize: search.pageSize }, replace: true })}
    >
      <TabsList className="border-b-0" aria-label="Secciones de la configuración">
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
        <EncabezadoConfiguracion tabs={tabs} />
        <TableScreenBody>
          {contexto.isError ? <ErrorNoticeBanner error={contexto.error} /> : <Skeleton className="h-96 w-full" />}
        </TableScreenBody>
      </>
    )
  }

  const puedeEditar = contexto.data.puedeConfigurar
  // Aviso de consulta bajo las pestañas para quien no edita (CLAUDE.md §13: el aviso en caja, no un texto suelto).
  const aviso = puedeEditar ? null : (
    <Alert className="mx-(--screen-spacing) mt-4 w-auto">
      <InfoIcon aria-hidden="true" />
      <AlertDescription>La configuración la define la secretaría de educación desde PIGSE. Usted la ve en consulta.</AlertDescription>
    </Alert>
  )

  if (pestana === "cronograma") return <CronogramaTab tabs={tabs} aviso={aviso} puedeEditar={puedeEditar} />
  if (pestana === "parametros") return <ParametrosTab tabs={tabs} aviso={aviso} puedeEditar={puedeEditar} />
  return <ProtocolosTab tabs={tabs} aviso={aviso} puedeEditar={puedeEditar} />
}
