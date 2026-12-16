import type { ReactNode } from "react"

import { TableScreenHeader, TableScreenTabs, TableScreenTitle, TableScreenToolbar } from "@/components/layout/table-screen"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { ETIQUETA_PESTANA_PLANTILLAS, PESTANAS_PLANTILLAS, type PestanaPlantillas } from "@/features/configuracion-reportes/api/types-plantillas"

/** Cabecera de Plantillas base: título, pestañas y la barra (buscador y acciones) de la pestaña abierta. */
export function CabeceraPlantillas({
  pestana,
  onPestana,
  children,
}: {
  pestana: PestanaPlantillas
  onPestana: (pestana: PestanaPlantillas) => void
  children: ReactNode
}) {
  return (
    <TableScreenHeader>
      <TableScreenTitle>Plantillas base</TableScreenTitle>
      <TableScreenTabs>
        <Tabs value={pestana} onValueChange={(v) => onPestana(v as PestanaPlantillas)}>
          <TabsList className="border-b-0" aria-label="Secciones de Plantillas base">
            {PESTANAS_PLANTILLAS.map((p) => (
              <TabsTrigger key={p} value={p}>
                {ETIQUETA_PESTANA_PLANTILLAS[p]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </TableScreenTabs>
      <TableScreenToolbar>{children}</TableScreenToolbar>
    </TableScreenHeader>
  )
}
