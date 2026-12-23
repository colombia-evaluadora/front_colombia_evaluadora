import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { EstudianteAcademico } from "@/features/portal/academico/components/estudiante-academico"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import { useCompromisosQuery } from "@/features/portal/seguimiento/compromisos/api/query/use-compromisos-query"
import { TarjetaCompromiso } from "@/features/portal/seguimiento/compromisos/components/tarjeta-compromiso"
import { CuerpoConsulta } from "@/features/portal/seguimiento/components/cuerpo-consulta"

const TITULO = "Compromisos"

/** Portal › Seguimiento › Compromisos (W.11.LIS.1 y 1a): solo el acudiente; acepta los Pendientes de aceptación. */
export function CompromisosPage() {
  return (
    <EstudianteAcademico titulo={TITULO}>
      {({ matriculaId, subtitulo }) => <CompromisosEstudiante matriculaId={matriculaId} subtitulo={subtitulo} />}
    </EstudianteAcademico>
  )
}

function CompromisosEstudiante({ matriculaId, subtitulo }: { matriculaId: number; subtitulo: string }) {
  const compromisos = useCompromisosQuery(matriculaId)
  return (
    <PantallaAcademico titulo={TITULO} subtitulo={subtitulo}>
      <CuerpoConsulta query={compromisos}>
        {(lista) =>
          lista.length === 0 ? (
            <Aviso tono="info">Aún no hay compromisos registrados.</Aviso>
          ) : (
            [...lista].sort((a, b) => Number(b.puedeAceptar) - Number(a.puedeAceptar)).map((c) => <TarjetaCompromiso key={c.id} compromiso={c} matriculaId={matriculaId} />)
          )
        }
      </CuerpoConsulta>
    </PantallaAcademico>
  )
}
