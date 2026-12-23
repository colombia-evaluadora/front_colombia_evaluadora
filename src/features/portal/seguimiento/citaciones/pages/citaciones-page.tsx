import { useNotify } from "@/components/notice/notice-context"
import { getErrorMessage } from "@/lib/api-client"
import { EstudianteAcademico } from "@/features/portal/academico/components/estudiante-academico"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import { useConfirmarCitacion } from "@/features/portal/seguimiento/citaciones/api/mutations/use-confirmar-citacion"
import { useCitacionesQuery } from "@/features/portal/seguimiento/citaciones/api/query/use-citaciones-query"
import { TablaCitaciones } from "@/features/portal/seguimiento/citaciones/components/tabla-citaciones"
import { CuerpoConsulta } from "@/features/portal/seguimiento/components/cuerpo-consulta"
import { avisarExito } from "@/features/portal/utils/avisos"

const TITULO = "Citaciones"

/** Portal › Seguimiento › Citaciones (W.10.LIS.1): solo el acudiente; confirma que recibió las Programadas. */
export function CitacionesPage() {
  return (
    <EstudianteAcademico titulo={TITULO}>
      {({ matriculaId, subtitulo }) => <CitacionesEstudiante matriculaId={matriculaId} subtitulo={subtitulo} />}
    </EstudianteAcademico>
  )
}

function CitacionesEstudiante({ matriculaId, subtitulo }: { matriculaId: number; subtitulo: string }) {
  const { notify } = useNotify()
  const citaciones = useCitacionesQuery(matriculaId)
  const confirmar = useConfirmarCitacion()

  return (
    <PantallaAcademico titulo={TITULO} subtitulo={subtitulo}>
      <CuerpoConsulta query={citaciones}>
        {(filas) => (
          <TablaCitaciones
            filas={filas}
            confirmandoId={confirmar.isPending ? (confirmar.variables?.citacionId ?? null) : null}
            onConfirmar={(c) =>
              confirmar.mutate(
                { matriculaId, citacionId: c.id },
                {
                  onSuccess: () => avisarExito(notify, "Citación confirmada."),
                  onError: (error) => notify(getErrorMessage(error), { variant: "error" }),
                },
              )
            }
          />
        )}
      </CuerpoConsulta>
    </PantallaAcademico>
  )
}
