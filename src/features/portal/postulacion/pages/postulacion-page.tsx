import { useEffect, useState } from "react"

import { NoticeProvider } from "@/components/notice/notice-context"
import { OfflineEmptyState } from "@/components/offline/offline-empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { PantallaPortal } from "@/features/portal/components/pantalla-portal"
import { portalPostulacionRoute } from "@/router"
import { elegirEstudiantePortal, useEstudiantePortal } from "@/features/portal/hooks/use-estudiante-portal"
import { usePostulacionQuery } from "@/features/portal/postulacion/api/query/use-postulacion-query"
import { FormPostulacion } from "@/features/portal/postulacion/components/form-postulacion"
import { VistaPostulacion } from "@/features/portal/postulacion/components/vista-postulacion"
import { vistaPostulacion } from "@/features/portal/postulacion/utils/estado"

const TITULO = "Postulación a especialidades"

/** Portal › Matrícula › Postulación a especialidades (W.6): la del estudiante elegido en la cabecera. */
export function PostulacionPage() {
  return (
    <NoticeProvider>
      <PostulacionContent />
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

function PostulacionContent() {
  const { estudiante, isPending, isError } = useEstudiantePortal()
  const { matricula } = portalPostulacionRoute.useSearch()
  // El aviso de la campana trae la matrícula del estudiante al que se refiere.
  useEffect(() => {
    if (matricula) elegirEstudiantePortal(matricula)
  }, [matricula])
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
  // Otro estudiante empieza sin el modo Cambiar cupo del anterior.
  return (
    <PostulacionEstudiante
      key={estudiante.matriculaId}
      matriculaId={estudiante.matriculaId}
      estudiante={estudiante.nombre}
    />
  )
}

function PostulacionEstudiante({ matriculaId, estudiante }: { matriculaId: number; estudiante: string }) {
  const { data: p, isPending, error, refetch } = usePostulacionQuery(matriculaId)
  const [editando, setEditando] = useState(false)

  if (isPending) return <Cargando />
  if (error || !p) {
    const sinRed = typeof navigator !== "undefined" && !navigator.onLine
    return (
      <PantallaPortal titulo={TITULO}>
        {sinRed ? (
          <OfflineEmptyState onRetry={() => refetch()} />
        ) : (
          <Aviso tono="warning">
            {error ? getErrorMessage(error) : "No se encontró la matrícula del estudiante."}
          </Aviso>
        )}
      </PantallaPortal>
    )
  }

  const vista = vistaPostulacion(p)
  if (vista === "formulario" || (editando && p.puedeModificar)) {
    return (
      <FormPostulacion
        key={String(editando)}
        postulacion={p}
        matriculaId={matriculaId}
        estudiante={estudiante}
        onCerrar={editando ? () => setEditando(false) : undefined}
      />
    )
  }
  return (
    <VistaPostulacion
      postulacion={p}
      vista={vista}
      matriculaId={matriculaId}
      estudiante={estudiante}
      onCambiar={() => setEditando(true)}
    />
  )
}
