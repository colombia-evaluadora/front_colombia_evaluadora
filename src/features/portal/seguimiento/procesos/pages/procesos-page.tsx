import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { EstudianteAcademico } from "@/features/portal/academico/components/estudiante-academico"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import { CuerpoConsulta } from "@/features/portal/seguimiento/components/cuerpo-consulta"
import { useProcesosQuery } from "@/features/portal/seguimiento/procesos/api/query/use-procesos-query"
import { TarjetaProceso } from "@/features/portal/seguimiento/procesos/components/tarjeta-proceso"

const TITULO = "Procesos disciplinarios"

/** Portal › Seguimiento › Procesos disciplinarios (W.12.LIS.1): solo el acudiente; confirma el recibido (Regla 35). */
export function ProcesosPage() {
  return (
    <EstudianteAcademico titulo={TITULO}>
      {({ matriculaId, subtitulo }) => <ProcesosEstudiante matriculaId={matriculaId} subtitulo={subtitulo} />}
    </EstudianteAcademico>
  )
}

function ProcesosEstudiante({ matriculaId, subtitulo }: { matriculaId: number; subtitulo: string }) {
  const procesos = useProcesosQuery(matriculaId)
  return (
    <PantallaAcademico titulo={TITULO} subtitulo={subtitulo}>
      <CuerpoConsulta query={procesos}>
        {(lista) =>
          lista.length === 0 ? (
            <Aviso tono="info">Su estudiante no tiene procesos disciplinarios.</Aviso>
          ) : (
            lista.map((p) => <TarjetaProceso key={p.id} proceso={p} matriculaId={matriculaId} />)
          )
        }
      </CuerpoConsulta>
    </PantallaAcademico>
  )
}
