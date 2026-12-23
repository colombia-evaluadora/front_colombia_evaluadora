import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { SeccionPlegable } from "@/components/seccion-plegable"
import { EstudianteAcademico } from "@/features/portal/academico/components/estudiante-academico"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import { CuerpoConsulta } from "@/features/portal/seguimiento/components/cuerpo-consulta"
import { useObservacionesPortalQuery } from "@/features/portal/seguimiento/observaciones/api/query/use-observaciones-query"
import { fechaOGuion } from "@/features/portal/seguimiento/utils/fechas"

const TITULO = "Observaciones y sugerencias"

/** Portal › Seguimiento › Observaciones y sugerencias (W.9.LIS.1): por período, la más reciente primero, sin autor. */
export function ObservacionesPage() {
  return (
    <EstudianteAcademico titulo={TITULO}>
      {({ matriculaId, subtitulo }) => <ObservacionesEstudiante matriculaId={matriculaId} subtitulo={subtitulo} />}
    </EstudianteAcademico>
  )
}

function ObservacionesEstudiante({ matriculaId, subtitulo }: { matriculaId: number; subtitulo: string }) {
  const observaciones = useObservacionesPortalQuery(matriculaId)
  return (
    <PantallaAcademico titulo={TITULO} subtitulo={subtitulo}>
      <CuerpoConsulta query={observaciones}>
        {(periodos) =>
          periodos.length === 0 ? (
            <Aviso tono="info">Aún no hay observaciones ni sugerencias.</Aviso>
          ) : (
            periodos.map((p) => (
              <SeccionPlegable key={`${p.anio}-${p.periodoId}`} titulo={[p.nombre, p.anio].filter(Boolean).join(" · ")}>
                <ul className="flex flex-col gap-4">
                  {p.observaciones.map((o) => (
                    <li key={o.id} className="flex flex-col gap-1">
                      <p className="text-sm font-medium">
                        {fechaOGuion(o.fecha)} · {o.titulo}
                      </p>
                      <p className="text-sm whitespace-pre-line [overflow-wrap:anywhere]">{o.texto}</p>
                    </li>
                  ))}
                </ul>
              </SeccionPlegable>
            ))
          )
        }
      </CuerpoConsulta>
    </PantallaAcademico>
  )
}
