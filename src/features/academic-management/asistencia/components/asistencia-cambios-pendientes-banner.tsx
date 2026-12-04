import { useNavigate } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { Popover, PopoverTrigger } from "@/components/ui/popover"

import { Banner, ListaAlerta } from "@/features/academic-management/reports/components/pending-changes-banners"
import {
  agruparPorSesion,
  useAprobacionesAsistenciaQuery,
} from "@/features/academic-management/asistencia/api/query/use-aprobaciones-asistencia-query"
import { paths } from "@/config/paths"

function formatFechaCorta(fecha: string | null): string {
  if (!fecha) return "Sin fecha"
  const [anio, mes, dia] = fecha.slice(0, 10).split("-")
  return `${dia}/${mes}/${anio}`
}

/** Regla 75: alerta naranja del coordinador, igual a la de Informes. */
export function AsistenciaCambiosPendientesBanner() {
  const { data: solicitudes = [] } = useAprobacionesAsistenciaQuery(true)
  const sesiones = agruparPorSesion(solicitudes)
  const navigate = useNavigate()
  // A.2.APR.3: Revisar abre la sesión en solo lectura, con Aprobar y Rechazar.
  function revisar(clave: string) {
    const s = sesiones.find((x) => x.clave === clave)
    if (!s) return
    navigate({
      to: paths.app.asistenciaRevision.getHref(),
      search: {
        grupo: s.fkGrupo,
        fecha: s.fecha ?? undefined,
        registro: s.diaria ? "diaria" : "clase",
        asignatura: s.fkAsignatura ?? undefined,
        formativa: s.fkActividad ?? undefined,
      },
    })
  }

  if (sesiones.length === 0) return null

  const estudiantes = sesiones.reduce((t, s) => t + new Set(s.solicitudes.map((x) => x.fk_tmatricula ?? x.estudiante)).size, 0)

  return (
    <>
      <div className="mb-4">
        <Banner
          color="orange"
          titulo="Docentes con cambios de asistencia pendientes de aprobación"
          descripcion="Se corrigió asistencia de sesiones de un período que ya no es calificable. Estos cambios requieren su aprobación."
        >
          <Popover>
            <PopoverTrigger
              render={
                <Button
                  variant="outline"
                  color="warning"
                  size="sm"
                  className="border-orange-stroke text-orange hover:bg-orange/10 focus-visible:ring-orange/20"
                />
              }
            >
              Ver cambios pendientes ({estudiantes})
            </PopoverTrigger>
            <ListaAlerta
              titulo={`Sesiones con cambios (${sesiones.length})`}
              descripcion="Docentes que corrigieron asistencia después del cierre del período."
              filas={sesiones.map((s) => {
                const n = new Set(s.solicitudes.map((x) => x.fk_tmatricula ?? x.estudiante)).size
                return {
                  key: s.clave,
                  docente: s.solicitante ?? "Sin docente",
                  asignatura: s.materia,
                  grupo: s.grupo,
                  detalle: `${formatFechaCorta(s.fecha)} · ${n} estudiante${n === 1 ? "" : "s"}`,
                  destino: s.clave,
                }
              })}
              onIr={revisar}
            />
          </Popover>
        </Banner>
      </div>
    </>
  )
}
