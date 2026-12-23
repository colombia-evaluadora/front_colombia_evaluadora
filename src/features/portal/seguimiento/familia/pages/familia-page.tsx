import { NoticeProvider } from "@/components/notice/notice-context"
import { OfflineEmptyState } from "@/components/offline/offline-empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { agruparListas } from "@/features/gestion-estudiantil/prevencion/utils/formularios-caracterizacion"
import { PantallaPortal } from "@/features/portal/components/pantalla-portal"
import { useEstudiantePortal } from "@/features/portal/hooks/use-estudiante-portal"
import {
  useFamiliaOpcionesQuery,
  useFamiliaQuery,
} from "@/features/portal/seguimiento/familia/api/query/use-familia-queries"
import { FormularioFamilia } from "@/features/portal/seguimiento/familia/components/formulario-familia"

const TITULO = "Familia y vivienda"

/** Portal › Seguimiento › Familia y vivienda (W.15): solo el acudiente; completa o confirma la caracterización del año. */
export function FamiliaPage() {
  return (
    <NoticeProvider>
      <FamiliaContent />
    </NoticeProvider>
  )
}

function Cargando() {
  return (
    <PantallaPortal titulo={TITULO}>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-40 w-full" />
    </PantallaPortal>
  )
}

function FamiliaContent() {
  const { estudiante, isPending, isError } = useEstudiantePortal()
  if (isPending) return <Cargando />
  if (isError || !estudiante) {
    return (
      <PantallaPortal titulo={TITULO}>
        <Aviso tono="info">
          {isError
            ? "No fue posible cargar sus estudiantes. Intente de nuevo más tarde."
            : "No tiene estudiantes con una matrícula activa."}
        </Aviso>
      </PantallaPortal>
    )
  }
  return <FamiliaEstudiante key={estudiante.matriculaId} matriculaId={estudiante.matriculaId} />
}

function FamiliaEstudiante({ matriculaId }: { matriculaId: number }) {
  const familia = useFamiliaQuery(matriculaId)
  const opciones = useFamiliaOpcionesQuery()
  if (familia.isPending || opciones.isPending) return <Cargando />
  const error = familia.error ?? opciones.error
  if (error || !familia.data || !opciones.data) {
    const sinRed = typeof navigator !== "undefined" && !navigator.onLine
    return (
      <PantallaPortal titulo={TITULO}>
        {sinRed ? (
          <OfflineEmptyState
            onRetry={() => {
              void familia.refetch()
              void opciones.refetch()
            }}
          />
        ) : (
          <Aviso tono="warning">{error ? getErrorMessage(error) : "No se encontró la información de la familia."}</Aviso>
        )}
      </PantallaPortal>
    )
  }
  return <FormularioFamilia matriculaId={matriculaId} datos={familia.data} listas={agruparListas(opciones.data)} />
}
