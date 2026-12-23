import type { ReactNode } from "react"

import { TableScreenHeader, TableScreenTabs, TableScreenTitle, TableScreenToolbar } from "@/components/layout/table-screen"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import {
  ETIQUETA_PESTANA_REPORTES,
  PESTANAS_REPORTES,
  type PestanaReportes,
} from "@/features/configuracion-reportes/api/types-reportes-externos"

/** Cabecera de Reportes externos (R.3.REP.1, CAL.1): título, las dos pestañas y la barra (buscador y acciones) de la abierta. */
export function CabeceraReportesExternos({
  pestana,
  onPestana,
  children,
}: {
  pestana: PestanaReportes
  onPestana: (pestana: PestanaReportes) => void
  children?: ReactNode
}) {
  return (
    <TableScreenHeader>
      <TableScreenTitle>Reportes externos</TableScreenTitle>
      <TableScreenTabs>
        <Tabs value={pestana} onValueChange={(v) => onPestana(v as PestanaReportes)}>
          <TabsList className="border-b-0" aria-label="Secciones de Reportes externos">
            {PESTANAS_REPORTES.map((p) => (
              <TabsTrigger key={p} value={p}>
                {ETIQUETA_PESTANA_REPORTES[p]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </TableScreenTabs>
      <TableScreenToolbar>{children}</TableScreenToolbar>
    </TableScreenHeader>
  )
}
