import { TableScreen } from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { configuracionReportesExternosRoute } from "@/router"

import { PestanaCalidad } from "@/features/configuracion-reportes/components/pestana-calidad"
import { PestanaReportesExternos } from "@/features/configuracion-reportes/components/pestana-reportes-externos"

/**
 * Reportes externos (R.3; informe 6 y 6.1): la configuración de los reportes para el SIMAT, el SIMPADE y demás sistemas externos y los
 * parámetros de calidad de la matrícula. Solo la abre el Superadministrador (menú CONFIG_REPORTES_EXTERNOS); no genera reportes.
 */
export function ReportesExternosPage() {
  const { pestana } = configuracionReportesExternosRoute.useSearch()
  return (
    <NoticeProvider>
      <TableScreen>{pestana === "CALIDAD" ? <PestanaCalidad /> : <PestanaReportesExternos />}</TableScreen>
    </NoticeProvider>
  )
}
