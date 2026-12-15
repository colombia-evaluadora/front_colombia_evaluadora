import type { ReactNode } from "react"

import { NoticeProvider } from "@/components/notice/notice-context"
import { OfflineEmptyState } from "@/components/offline/offline-empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { usePortalContextoQuery } from "@/features/portal/academico/api/query/use-portal-contexto-query"
import type { ContextoAcademico } from "@/features/portal/academico/api/types"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import { subtituloEstudiante } from "@/features/portal/academico/utils/subtitulo"
import { useEsAcudiente, useEstudiantePortal } from "@/features/portal/hooks/use-estudiante-portal"

export interface EstudianteAcademicoProps {
  titulo: ReactNode
  ruta?: ReactNode
  onVolver?: () => void
  children: (datos: {
    matriculaId: number
    contexto: ContextoAcademico
    subtitulo: string
    esAcudiente: boolean
  }) => ReactNode
}

/**
 * Estudiante de la cabecera + su contexto (W.1 a W.4): resuelve cargando, error y «sin estudiantes» para que
 * cada pantalla reciba el contexto ya cargado. El hijo lleva `key={matriculaId}` para no arrastrar estado del anterior.
 */
export function EstudianteAcademico(props: EstudianteAcademicoProps) {
  return (
    <NoticeProvider>
      <Resolver {...props} />
    </NoticeProvider>
  )
}

function Cargando({ titulo, ruta, onVolver }: Pick<EstudianteAcademicoProps, "titulo" | "ruta" | "onVolver">) {
  return (
    <PantallaAcademico titulo={titulo} ruta={ruta} onVolver={onVolver}>
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-40 w-full" />
    </PantallaAcademico>
  )
}

function Resolver(props: EstudianteAcademicoProps) {
  const { estudiante, isPending, isError } = useEstudiantePortal()
  if (isPending) return <Cargando {...props} />
  if (isError || !estudiante) {
    return (
      <PantallaAcademico titulo={props.titulo} ruta={props.ruta} onVolver={props.onVolver}>
        <Aviso tono="info">
          {isError
            ? "No fue posible cargar sus estudiantes. Intente de nuevo más tarde."
            : "No tiene estudiantes con una matrícula activa."}
        </Aviso>
      </PantallaAcademico>
    )
  }
  return <ConContexto key={estudiante.matriculaId} matriculaId={estudiante.matriculaId} {...props} />
}

function ConContexto({ matriculaId, titulo, ruta, onVolver, children }: EstudianteAcademicoProps & { matriculaId: number }) {
  const esAcudiente = useEsAcudiente()
  const { data: contexto, isPending, error, refetch } = usePortalContextoQuery(matriculaId)
  if (isPending) return <Cargando titulo={titulo} ruta={ruta} onVolver={onVolver} />
  if (error || !contexto) {
    const sinRed = typeof navigator !== "undefined" && !navigator.onLine
    return (
      <PantallaAcademico titulo={titulo} ruta={ruta} onVolver={onVolver}>
        {sinRed ? (
          <OfflineEmptyState onRetry={() => refetch()} />
        ) : (
          <Aviso tono="warning">
            {error ? getErrorMessage(error) : "No se encontró la matrícula del estudiante."}
          </Aviso>
        )}
      </PantallaAcademico>
    )
  }
  return <>{children({ matriculaId, contexto, subtitulo: subtituloEstudiante(contexto, esAcudiente), esAcudiente })}</>
}
