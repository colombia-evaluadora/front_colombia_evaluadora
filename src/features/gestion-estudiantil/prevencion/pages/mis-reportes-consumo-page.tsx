import { TableScreen } from "@/components/layout/table-screen"
import { NoticeProvider } from "@/components/notice/notice-context"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { MisReportesConsumoTab } from "@/features/gestion-estudiantil/prevencion/components/acompanamientos/mis-reportes-consumo-tab"

/**
 * Mis reportes de consumo para quien no tiene Prevención y retención (el Gestor administrativo, G.8.CON.7b): es la
 * única pestaña. Menú CONSUMO_MIS_REPORTES.
 */
export function MisReportesConsumoPage() {
  return (
    <NoticeProvider>
      <TableScreen>
        <MisReportesConsumoTab
          tabs={
            <Tabs value="mis-reportes-consumo">
              <TabsList className="border-b-0" aria-label="Secciones de prevención y retención">
                <TabsTrigger value="mis-reportes-consumo">Mis reportes de consumo</TabsTrigger>
              </TabsList>
            </Tabs>
          }
        />
      </TableScreen>
    </NoticeProvider>
  )
}
