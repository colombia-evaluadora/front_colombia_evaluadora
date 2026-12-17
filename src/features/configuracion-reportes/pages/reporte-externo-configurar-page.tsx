import { useNavigate } from "@tanstack/react-router"

import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { ErrorNoticeBanner } from "@/components/notice/error-notice-banner"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Skeleton } from "@/components/ui/skeleton"
import { paths } from "@/config/paths"
import { configuracionReportesExternoConfigurarRoute } from "@/router"

import { useReporteExternoQuery } from "@/features/configuracion-reportes/api/query/use-reportes-externos-query"
import { ReporteExternoConfigurarContenido } from "@/features/configuracion-reportes/components/reporte-externo-configurar-contenido"
import { cabeceraGuardada } from "@/features/configuracion-reportes/lib/reportes-externos"

/**
 * Configurar o consultar un reporte externo (R.3.CFG.1 a 6). Solo un Borrador se modifica; el resto se ve sin controles de edición.
 */
export function ReporteExternoConfigurarPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <Pantalla />
      </TableScreen>
    </NoticeProvider>
  )
}

function Pantalla() {
  const navigate = useNavigate()
  const { id } = configuracionReportesExternoConfigurarRoute.useParams()
  const { nombre } = configuracionReportesExternoConfigurarRoute.useSearch()
  const q = useReporteExternoQuery(Number(id))

  if (!q.data) {
    return (
      <>
        <TableScreenHeader>
          <TableScreenTitle ruta="Reportes externos" onVolver={() => void navigate({ to: paths.app.configuracionReportesExternos.getHref() })}>
            {nombre || "Configurar reporte"}
          </TableScreenTitle>
        </TableScreenHeader>
        <TableScreenBody>{q.isError ? <ErrorNoticeBanner error={q.error} /> : <Skeleton className="h-96 w-full" />}</TableScreenBody>
      </>
    )
  }

  // Al guardar la cabecera el formulario se rearma con lo guardado; las columnas no lo reinician.
  return <ReporteExternoConfigurarContenido key={`${q.data.id}|${JSON.stringify(cabeceraGuardada(q.data))}`} detalle={q.data} />
}
