import { useNavigate, useParams, useSearch } from "@tanstack/react-router"

import { NoticeProvider } from "@/components/notice/notice-context"
import { TableScreen, TableScreenBody, TableScreenHeader, TableScreenTitle } from "@/components/layout/table-screen"
import { paths } from "@/config/paths"

import { UnidadDetallePanel } from "@/features/planeador/components/unidad-detalle-panel"
import { UNIDAD_TAB_FALLBACK } from "@/features/planeador/components/planeador-tabs"
import { esAjena } from "@/features/planeador/lib/docente-dueno"
import { useUnidadDetalleQuery } from "@/features/planeador/api/query/use-unidades-query"
import { PlaneadorSoloLecturaScope } from "@/features/planeador/hooks/use-planeador-solo-lectura"
import { usePlaneadorDocenteScope } from "@/features/planeador/hooks/use-planeador-docente-scope"

/**
 * Detalle de una unidad en página propia (A.2.UNI.INF.2/INF.3). Fase 1: marco mínimo con el panel actual;
 * la fase 2 lo rehace (Volver/Imprimir/Modificar, pestañas, banner de colaborador).
 */
export function PlaneadorUnidadDetallePage() {
  return (
    <NoticeProvider>
      <PlaneadorUnidadDetalleContent />
    </NoticeProvider>
  )
}

function PlaneadorUnidadDetalleContent() {
  const navigate = useNavigate()
  const { unidadId } = useParams({ strict: false }) as { unidadId?: string }
  const { instrumento } = useSearch({ strict: false }) as { instrumento?: string }
  const scope = usePlaneadorDocenteScope()
  const rotulo = instrumento ?? UNIDAD_TAB_FALLBACK
  const { data: unidad } = useUnidadDetalleQuery(unidadId ? Number(unidadId) : undefined)

  const volver = () =>
    void navigate({
      to: paths.app.planeadorUnidades.getHref(),
      search: instrumento ? { instrumento } : undefined,
    })

  return (
    <TableScreen>
      <TableScreenHeader>
        <TableScreenTitle ruta={rotulo} onVolver={volver}>
          {unidad?.nombre ?? rotulo}
        </TableScreenTitle>
      </TableScreenHeader>
      <TableScreenBody>
        {unidadId && (
          <PlaneadorSoloLecturaScope activo={scope.puedeElegirDocente && esAjena(unidad)}>
            <UnidadDetallePanel unidadId={unidadId} rotuloUnidad={rotulo} onDeleted={volver} />
          </PlaneadorSoloLecturaScope>
        )}
      </TableScreenBody>
    </TableScreen>
  )
}
