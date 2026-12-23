import { format, parseISO } from "date-fns"
import { es } from "date-fns/locale"

import { NoticeProvider } from "@/components/notice/notice-context"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircleIcon, InfoIcon, WarningIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/api-client"

import { useEncuestaQuery } from "@/features/portal/encuestas/api/query/use-encuesta-query"
import { FormEncuesta } from "@/features/portal/encuestas/components/form-encuesta"
import { PantallaEncuesta } from "@/features/portal/encuestas/components/pantalla-encuesta"
import { useEstudiantePortal } from "@/features/portal/hooks/use-estudiante-portal"
import { portalEncuestaRoute } from "@/router"

/**
 * Encuesta anónima del portal (D.7.ENC.4): el acudiente la responde por el estudiante elegido en la cabecera. El
 * NoticeProvider es ancestro del formulario para que sus avisos salgan en la pantalla.
 */
export function EncuestaPage() {
  return (
    <NoticeProvider>
      <EncuestaContent />
    </NoticeProvider>
  )
}

function Mensaje({ tono, titulo, children }: { tono: "info" | "success" | "warning"; titulo?: string; children: string }) {
  const Icono = tono === "success" ? CheckCircleIcon : tono === "warning" ? WarningIcon : InfoIcon
  return (
    <PantallaEncuesta titulo={titulo}>
      <Alert variant={tono === "success" ? "default" : tono}>
        <Icono aria-hidden="true" />
        <AlertDescription>{children}</AlertDescription>
      </Alert>
    </PantallaEncuesta>
  )
}

function EncuestaContent() {
  const { id } = portalEncuestaRoute.useParams()
  const { estudiante, isPending, isError } = useEstudiantePortal()
  if (isPending) {
    return (
      <PantallaEncuesta>
        <Skeleton className="h-48 w-full" />
      </PantallaEncuesta>
    )
  }
  if (isError || !estudiante) {
    return (
      <Mensaje tono="info">
        {isError ? "No fue posible cargar sus estudiantes. Intente de nuevo más tarde." : "No tiene estudiantes con una matrícula activa."}
      </Mensaje>
    )
  }
  // Otro estudiante de la cabecera empieza con el formulario en blanco.
  return <EncuestaEstudiante key={estudiante.matriculaId} encuestaId={Number(id)} matriculaId={estudiante.matriculaId} />
}

function EncuestaEstudiante({ encuestaId, matriculaId }: { encuestaId: number; matriculaId: number }) {
  const { data: encuesta, isPending, error } = useEncuestaQuery(encuestaId, matriculaId)

  if (isPending) {
    return (
      <PantallaEncuesta>
        <Skeleton className="h-48 w-full" />
      </PantallaEncuesta>
    )
  }
  if (error || !encuesta) {
    return <Mensaje tono="warning">{error ? getErrorMessage(error) : "Esta encuesta no es para el estudiante elegido."}</Mensaje>
  }
  if (encuesta.yaRespondio) {
    return (
      <Mensaje tono="success" titulo={encuesta.titulo}>
        Ya respondió esta encuesta. Su respuesta es anónima y no se puede modificar.
      </Mensaje>
    )
  }
  if (!encuesta.abierta) {
    return (
      <Mensaje tono="info" titulo={encuesta.titulo}>
        {`La encuesta cerró el ${format(parseISO(encuesta.cierra), "d MMM yyyy", { locale: es })}.`}
      </Mensaje>
    )
  }
  return <FormEncuesta encuesta={encuesta} matriculaId={matriculaId} />
}
