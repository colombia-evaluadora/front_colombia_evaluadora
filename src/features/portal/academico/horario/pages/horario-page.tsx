import { useState } from "react"

import { Button } from "@/components/ui/button"
import { FileDownloadOutlinedIcon, SpinnerIcon } from "@/components/ui/icons"
import { Skeleton } from "@/components/ui/skeleton"
import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { downloadReport } from "@/lib/report-client"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { useHorarioPortalQuery } from "@/features/portal/academico/api/query/use-horario-query"
import type { ContextoAcademico } from "@/features/portal/academico/api/types"
import { EstudianteAcademico } from "@/features/portal/academico/components/estudiante-academico"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import { GrillaHorario } from "@/features/portal/academico/horario/components/grilla-horario"
import { pieHorario } from "@/features/portal/academico/utils/horario"

/** Portal › Académico › Horario (W.3.LIS.1): el horario del grupo del estudiante elegido. */
export function HorarioPage() {
  return (
    <EstudianteAcademico titulo="Horario">
      {({ matriculaId, contexto, subtitulo }) => (
        <HorarioEstudiante matriculaId={matriculaId} contexto={contexto} subtitulo={subtitulo} />
      )}
    </EstudianteAcademico>
  )
}

function HorarioEstudiante({
  matriculaId,
  contexto,
  subtitulo,
}: {
  matriculaId: number
  contexto: ContextoAcademico
  subtitulo: string
}) {
  const { data: filas = [], isPending, error } = useHorarioPortalQuery(matriculaId)
  const { notify } = useNotify()
  const [descargando, setDescargando] = useState(false)

  const descargar = async () => {
    setDescargando(true)
    const resultado = await downloadReport("periodo-horarios", {
      format: "pdf",
      filters: { FK_GRUPOS: [contexto.grupoId] },
    })
    setDescargando(false)
    if (resultado.status === "error") notify(resultado.message, { variant: "error" })
  }

  return (
    <PantallaAcademico
      titulo="Horario"
      subtitulo={subtitulo}
      acciones={
        <Button variant="outline" color="neutral" disabled={descargando || filas.length === 0} onClick={descargar}>
          {descargando ? (
            <SpinnerIcon data-icon="inline-start" className="animate-spin" />
          ) : (
            <FileDownloadOutlinedIcon data-icon="inline-start" />
          )}
          Descargar PDF
        </Button>
      }
    >
      {isPending ? (
        <Skeleton className="h-64 w-full" />
      ) : error ? (
        <Aviso tono="warning">{getErrorMessage(error)}</Aviso>
      ) : filas.length === 0 ? (
        <p className="text-muted-foreground text-sm">El horario del grupo aún no está cargado.</p>
      ) : (
        <>
          <GrillaHorario filas={filas} />
          <p className="text-muted-foreground text-sm">{pieHorario(filas, contexto.jornada)}</p>
        </>
      )}
    </PantallaAcademico>
  )
}
