import { ControlPointIcon, InfoIcon } from "@/components/ui/icons"
import { Link } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { paths } from "@/config/paths"

import { AcademicPeriodsDataTable } from "@/features/establishment/academic-period/components/table/table-academic-periods"
import { NoticeProvider } from "@/components/notice/notice-context"
import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { SOLO_CONSULTA_ROL } from "@/features/establishment/academic-period/utils/period-read-only"

export function AcademicPeriodsPage() {
  const { puedeCrear, puedeEditar, isLoading } = useMenuPermission("PERIODOS_ACADEMICOS")
  // Sección 8: un rol que solo consulta la vista (p. ej. los territoriales) lo ve fijo arriba.
  const soloConsulta = !isLoading && !puedeCrear && !puedeEditar

  return (
    <NoticeProvider>
      <AcademicPeriodsDataTable
        title="Períodos académicos"
        notice={
          soloConsulta ? (
            <p className="mb-3 flex items-start gap-2 rounded-md border border-blue-stroke bg-blue-22 px-3 py-2 text-sm">
              <InfoIcon className="mt-0.5 size-4 shrink-0 text-blue" aria-hidden />
              {SOLO_CONSULTA_ROL}
            </p>
          ) : undefined
        }
        action={
          puedeCrear ? (
            <Button
              color="primary"
              size="sm"
              render={<Link to={paths.app.periodosAcademicosAgregar.getHref()} search={(prev) => prev} />}
              nativeButton={false}
            >
              <ControlPointIcon data-icon="inline-start" />
              Nuevo período académico
            </Button>
          ) : undefined
        }
      />
    </NoticeProvider>
  )
}
