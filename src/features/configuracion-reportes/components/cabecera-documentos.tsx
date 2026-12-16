import type { ReactNode } from "react"

import { TableScreenHeader, TableScreenTabs, TableScreenTitle } from "@/components/layout/table-screen"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { ETIQUETA_PESTANA_PAGINA, PESTANAS_PAGINA, type PestanaPagina } from "@/features/configuracion-reportes/api/types"

/**
 * Cabecera de la página Documentos (R.1.LIS y R.1.ENC): título con «Solo lectura» para quien solo consulta, sus acciones y
 * las pestañas Documentos y Encabezado y pie. `children` es la barra de herramientas de la pestaña (el buscador del listado).
 */
export function CabeceraDocumentos({
  pestana,
  onPestana,
  soloLectura,
  acciones,
  children,
}: {
  pestana: PestanaPagina
  onPestana: (pestana: PestanaPagina) => void
  soloLectura: boolean
  acciones?: ReactNode
  children?: ReactNode
}) {
  return (
    <TableScreenHeader>
      <TableScreenTitle action={acciones}>
        <span className="inline-flex flex-wrap items-center gap-2">
          Documentos
          {soloLectura ? (
            <Badge variant="soft" color="neutral">
              Solo lectura
            </Badge>
          ) : null}
        </span>
      </TableScreenTitle>
      <TableScreenTabs>
        <Tabs value={pestana} onValueChange={(v) => onPestana(v as PestanaPagina)}>
          <TabsList className="border-b-0" aria-label="Secciones de Documentos">
            {PESTANAS_PAGINA.map((p) => (
              <TabsTrigger key={p} value={p}>
                {ETIQUETA_PESTANA_PAGINA[p]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </TableScreenTabs>
      {children}
    </TableScreenHeader>
  )
}
