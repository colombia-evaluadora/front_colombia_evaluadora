import { Link, useLocation } from "@tanstack/react-router"

import { TableScreenTabs } from "@/components/layout/table-screen"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { paths } from "@/config/paths"
import { BITACORA_MODULO_SLUG } from "@/features/bitacora/api/types/bitacora"
import { useModulosBitacora } from "@/features/bitacora/hooks/use-modulos-bitacora"

/** Pestañas de Registro de actividad: cada una es un enlace a su vista. La Bitácora abre en el primer módulo del rol. */
export function AuditViewTabs() {
  const pathname = useLocation({ select: (l) => l.pathname })
  const { modulos, verDocumentos } = useModulosBitacora()

  const vistas = [
    { label: "Por sesión", base: paths.app.auditoriaSesiones.getHref() },
    { label: "Por tablas", base: paths.app.auditoriaTablas.getHref() },
    ...(modulos.length > 0
      ? [
          {
            label: "Bitácora",
            base: paths.app.bitacora.getHref(),
            to: paths.app.bitacoraModulo.getHref(BITACORA_MODULO_SLUG[modulos[0]]),
          },
        ]
      : []),
    ...(verDocumentos ? [{ label: "Documentos emitidos", base: paths.app.bitacoraDocumentos.getHref() }] : []),
    // Mismo alcance que la Bitácora: quien no la ve tampoco tiene usuarios a cargo.
    ...(modulos.length > 0 ? [{ label: "Ingresos", base: paths.app.registroIngresos.getHref() }] : []),
  ]
  const activa = vistas.find((vista) => pathname.startsWith(vista.base))?.base ?? null

  return (
    <TableScreenTabs>
      <Tabs value={activa} aria-label="Vistas de Registro de actividad">
        {/* El borde inferior ya lo pone TableScreenTabs. */}
        <TabsList className="border-b-0">
          {vistas.map(({ label, base, to = base }) => (
            <TabsTrigger key={base} value={base} nativeButton={false} render={<Link to={to} />}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </TableScreenTabs>
  )
}
