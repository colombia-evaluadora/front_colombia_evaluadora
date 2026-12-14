import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { ChartBarIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"

/** Entrada a la Estadística de rendimiento desde la cabecera de Informes; hereda el contexto elegido. */
export function BotonEstadistica({ sede, anio, jornada }: { sede: number | null; anio: number | null; jornada: number | null }) {
  const { puedeVer } = useMenuPermission("INFORMES")
  if (!puedeVer) return null
  return (
    <Button
      variant="outline"
      color="neutral"
      nativeButton={false}
      render={
        <Link
          to={paths.app.gestionAcademicaInformesEstadistica.getHref()}
          search={{
            sedes: sede == null ? undefined : [sede],
            anio: anio ?? undefined,
            jornadas: jornada == null ? undefined : [jornada],
          }}
        />
      }
    >
      <ChartBarIcon data-icon="inline-start" />
      Estadística
    </Button>
  )
}
