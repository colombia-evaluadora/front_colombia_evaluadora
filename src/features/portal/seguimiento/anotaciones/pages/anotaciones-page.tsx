import { useNavigate } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { CalendarIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"
import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { EstudianteAcademico } from "@/features/portal/academico/components/estudiante-academico"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import { useAnotacionesQuery } from "@/features/portal/seguimiento/anotaciones/api/query/use-anotaciones-query"
import { TablaAnotaciones } from "@/features/portal/seguimiento/anotaciones/components/tabla-anotaciones"
import { useCitacionesQuery } from "@/features/portal/seguimiento/citaciones/api/query/use-citaciones-query"
import {
  citacionPorConfirmar,
  textoCitacionPorConfirmar,
} from "@/features/portal/seguimiento/citaciones/utils/citaciones"
import { CuerpoConsulta } from "@/features/portal/seguimiento/components/cuerpo-consulta"

const TITULO = "Anotaciones y reconocimientos"

/** Portal › Seguimiento › Anotaciones y reconocimientos (W.8.LIS.1): consulta del acudiente y del estudiante. */
export function AnotacionesPage() {
  return (
    <EstudianteAcademico titulo={TITULO}>
      {({ matriculaId, subtitulo, esAcudiente }) => (
        <AnotacionesEstudiante matriculaId={matriculaId} subtitulo={subtitulo} esAcudiente={esAcudiente} />
      )}
    </EstudianteAcademico>
  )
}

function AnotacionesEstudiante({
  matriculaId,
  subtitulo,
  esAcudiente,
}: {
  matriculaId: number
  subtitulo: string
  esAcudiente: boolean
}) {
  const navigate = useNavigate()
  const anotaciones = useAnotacionesQuery(matriculaId)
  const citaciones = useCitacionesQuery(matriculaId, esAcudiente)
  const porConfirmar = citacionPorConfirmar(citaciones.data ?? [])

  return (
    <PantallaAcademico titulo={TITULO} subtitulo={subtitulo}>
      {porConfirmar ? (
        <div className="flex flex-wrap items-center gap-2">
          <Aviso tono="info" className="min-w-0 flex-1">
            {textoCitacionPorConfirmar(porConfirmar)}
          </Aviso>
          <Button
            variant="outline"
            color="neutral"
            onClick={() => navigate({ to: paths.app.portalCitaciones.getHref() })}
          >
            <CalendarIcon data-icon="inline-start" />
            Ver citaciones
          </Button>
        </div>
      ) : null}
      <CuerpoConsulta query={anotaciones}>{(filas) => <TablaAnotaciones filas={filas} />}</CuerpoConsulta>
    </PantallaAcademico>
  )
}
