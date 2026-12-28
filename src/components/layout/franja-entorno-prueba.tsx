import { WarningIcon } from "@/components/ui/icons"

import { useEntornoQuery } from "@/features/administration/licencia/api/query/use-entorno-query"

/** Aviso fijo bajo la cabecera, sin cerrar, en todas las pantallas de un entorno de prueba (E.1.EST.4h). */
export function FranjaEntornoPrueba() {
  const { data: entorno } = useEntornoQuery()
  if (entorno !== "PRUEBA") return null
  // Misma caja y márgenes que los demás avisos de la app; el fondo gris opaco la deja fija sobre el contenido.
  return (
    <div role="status" data-slot="franja-entorno-prueba" className="sticky top-14 z-30 bg-sidebar pt-3">
      <div className="mr-4 mb-3 flex items-start gap-2 rounded-md border border-yellow-stroke bg-yellow-22 px-4 py-2 text-sm font-medium text-foreground max-md:ml-4">
        <WarningIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-yellow" />
        <p className="grow">Entorno de prueba. Los datos y los documentos de este entorno no tienen validez oficial.</p>
      </div>
    </div>
  )
}
