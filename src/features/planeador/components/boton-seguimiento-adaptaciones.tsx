import { Link, useParams } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { paths } from "@/config/paths"

/** BL6.4: lleva al registro que impide quitar la adaptación o el estudiante; solo hay uno en una actividad ya guardada. */
export function BotonSeguimientoAdaptaciones() {
  const { actividadId } = useParams({ strict: false }) as { actividadId?: string }
  if (!actividadId) return null
  return (
    <Button
      variant="outline"
      color="neutral"
      nativeButton={false}
      render={<Link to={paths.app.planeadorSeguimientoAdaptaciones.getHref(actividadId)} />}
    >
      Ver Seguimiento de adaptaciones
    </Button>
  )
}
