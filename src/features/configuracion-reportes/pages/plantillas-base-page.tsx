import { TableScreen } from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { configuracionReportesPlantillasRoute } from "@/router"

import { PlantillasAvisos } from "@/features/configuracion-reportes/components/plantillas-avisos"
import { PlantillasDocumentos } from "@/features/configuracion-reportes/components/plantillas-documentos"
import { PlantillasModelos } from "@/features/configuracion-reportes/components/plantillas-modelos"

/**
 * Plantillas base (R.2; informe 3): la configuración de los documentos para toda la plataforma, los avisos por correo y los
 * modelos gráficos. La abre quien tiene el menú CONFIG_REPORTES_PLANTILLAS.
 */
export function PlantillasBasePage() {
  const { pestana } = configuracionReportesPlantillasRoute.useSearch()
  return (
    <NoticeProvider>
      <TableScreen>
        {pestana === "AVISOS" ? <PlantillasAvisos /> : pestana === "MODELOS" ? <PlantillasModelos /> : <PlantillasDocumentos />}
      </TableScreen>
    </NoticeProvider>
  )
}
