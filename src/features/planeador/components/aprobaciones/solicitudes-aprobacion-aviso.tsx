import { useNavigate } from "@tanstack/react-router"

import { Button } from "@/components/ui/button"
import { ArrowRightIcon, WarningIcon } from "@/components/ui/icons"
import { paths } from "@/config/paths"

import { useMenuPermission } from "@/features/navigation/api/use-menu-permission"
import { useSolicitudesPendientesQuery } from "@/features/planeador/api/query/use-solicitudes-pendientes-query"
import type { SolicitudPendiente } from "@/features/planeador/api/types/aprobacion"
import {
  agruparSolicitudes,
  fechaCorta,
  type DestinoRevision,
} from "@/features/planeador/lib/solicitudes-pendientes"

/** A.5.LIS.1: solicitudes de aprobación que el coordinador puede decidir; sin permiso o con error, no muestra nada. */
export function SolicitudesAprobacionAviso({ grupoId, periodos }: { grupoId?: number; periodos?: number[] }) {
  const navigate = useNavigate()
  const planeador = useMenuPermission("PLANEADOR")
  const asistencias = useMenuPermission("ASISTENCIAS")
  const { data = [] } = useSolicitudesPendientesQuery(planeador.puedeEditar || asistencias.puedeEditar, grupoId)
  const delPeriodo = (s: SolicitudPendiente) =>
    periodos == null || periodos.length === 0 || s.origen.fk_tperiodo_evaluacion == null || periodos.includes(s.origen.fk_tperiodo_evaluacion)
  const filas = agruparSolicitudes(data.filter(delPeriodo))

  if (filas.length === 0) return null

  function revisar(destino: DestinoRevision) {
    if (destino.tipo === "solicitud") {
      void navigate({ to: paths.app.planeadorAprobacion.getHref(String(destino.pkSolicitud)) })
      return
    }
    const { grupo, fecha, registro, asignatura, formativa } = destino
    void navigate({ to: paths.app.asistenciaRevision.getHref(), search: { grupo, fecha, registro, asignatura, formativa } })
  }

  return (
    <section
      role="alert"
      aria-label="Solicitudes de aprobación"
      className="mb-4 rounded-md border border-orange-stroke bg-orange-22 px-4 py-3"
    >
      <h2 className="flex items-center gap-2.5 text-base font-semibold text-foreground">
        <WarningIcon className="size-4.5 shrink-0 text-orange" />
        Solicitudes de aprobación ({filas.length})
      </h2>
      <div className="mt-3 overflow-x-auto rounded-md border border-border bg-background">
        <table className="w-full text-sm">
          <thead className="text-left">
            <tr>
              <th className="px-3 py-2 font-semibold">Responsable de enseñanza</th>
              <th className="px-3 py-2 font-semibold">Actividad o sesión</th>
              <th className="px-3 py-2 font-semibold">Grado/Grupo</th>
              <th className="px-3 py-2 font-semibold">Asignatura</th>
              <th className="px-3 py-2 font-semibold">Tipo de solicitud</th>
              <th className="px-3 py-2 font-semibold">Fecha</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.clave} className="border-t border-border">
                <td className="px-3 py-2">{f.responsable}</td>
                <td className="px-3 py-2">{f.actividad}</td>
                <td className="px-3 py-2 whitespace-nowrap">{f.grupo}</td>
                <td className="px-3 py-2">{f.asignatura}</td>
                <td className="px-3 py-2">{f.tipo}</td>
                <td className="px-3 py-2 whitespace-nowrap">{fechaCorta(f.fecha)}</td>
                <td className="px-3 py-2 whitespace-nowrap">
                  <Button type="button" variant="link" color="primary" size="xs" onClick={() => revisar(f.destino)}>
                    Revisar
                    <ArrowRightIcon data-icon="inline-end" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
