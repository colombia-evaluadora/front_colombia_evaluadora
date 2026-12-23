import { Aviso } from "@/features/coverage/inscripcion-reservas/components/reserva-ui"
import { EstudianteAcademico } from "@/features/portal/academico/components/estudiante-academico"
import { PantallaAcademico } from "@/features/portal/academico/components/pantalla-academico"
import {
  useActividadesServicioSocialQuery,
  useEstrategiasPermanenciaQuery,
} from "@/features/portal/seguimiento/actividades/api/query/use-actividades-queries"
import { BarraServicioSocial } from "@/features/portal/seguimiento/actividades/components/barra-servicio-social"
import { TablaActividades } from "@/features/portal/seguimiento/actividades/components/tabla-actividades"
import {
  CHIP_SERVICIO,
  partesAvisoServicio,
  textoEstrategia,
} from "@/features/portal/seguimiento/actividades/utils/servicio-social"
import { ChipEstado } from "@/features/portal/seguimiento/components/chip-estado"
import { CuerpoConsulta } from "@/features/portal/seguimiento/components/cuerpo-consulta"
import { TarjetaSeguimiento } from "@/features/portal/seguimiento/components/tarjeta-seguimiento"

const TITULO = "Actividades y servicio social"

/** Portal › Seguimiento › Actividades y servicio social (W.14.ACT.1, 1a y AVI.1): consulta del acudiente y del estudiante de Media. */
export function ActividadesPage() {
  return (
    <EstudianteAcademico titulo={TITULO}>
      {({ matriculaId, subtitulo, esAcudiente }) => (
        <ActividadesEstudiante matriculaId={matriculaId} subtitulo={subtitulo} esAcudiente={esAcudiente} />
      )}
    </EstudianteAcademico>
  )
}

function ActividadesEstudiante({
  matriculaId,
  subtitulo,
  esAcudiente,
}: {
  matriculaId: number
  subtitulo: string
  esAcudiente: boolean
}) {
  const actividades = useActividadesServicioSocialQuery(matriculaId)
  const estrategias = useEstrategiasPermanenciaQuery(matriculaId, esAcudiente)

  return (
    <PantallaAcademico titulo={TITULO} subtitulo={subtitulo}>
      <CuerpoConsulta query={actividades}>
        {(d) =>
          !d.aplica ? (
            <Aviso tono="info">Esta opción es para el estudiante de Media.</Aviso>
          ) : (
            <>
              {esAcudiente && d.aviso ? (
                <Aviso tono="warning">
                  <strong className="block text-base">Servicio social pendiente</strong>
                  {partesAvisoServicio(d.estudiante, d.aviso).map((parte, i) =>
                    i % 2 === 1 ? <strong key={parte}>{parte}</strong> : parte,
                  )}
                </Aviso>
              ) : null}
              <div className="grid gap-4 lg:grid-cols-2">
              <TarjetaSeguimiento titulo="Actividades">
                <TablaActividades actividades={d.actividades} />
              </TarjetaSeguimiento>
              <div className="flex flex-col gap-4">
              {d.servicioSocial ? (
                <TarjetaSeguimiento
                  titulo="Servicio social"
                  chip={<ChipEstado {...CHIP_SERVICIO[d.servicioSocial.estado]} />}
                >
                  <BarraServicioSocial servicio={d.servicioSocial} />
                </TarjetaSeguimiento>
              ) : null}
              {esAcudiente ? (
                <TarjetaSeguimiento titulo="Estrategias de permanencia">
                  {estrategias.isPending ? null : estrategias.error ? (
                    <p className="text-sm">No fue posible cargar las estrategias de permanencia.</p>
                  ) : estrategias.data?.length ? (
                    <ul className="flex flex-col gap-1 text-sm">
                      {estrategias.data.map((e) => (
                        <li key={e.id}>{textoEstrategia(e)}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm">Su estudiante no tiene estrategias de permanencia.</p>
                  )}
                </TarjetaSeguimiento>
              ) : null}
              </div>
              </div>
            </>
          )
        }
      </CuerpoConsulta>
    </PantallaAcademico>
  )
}
