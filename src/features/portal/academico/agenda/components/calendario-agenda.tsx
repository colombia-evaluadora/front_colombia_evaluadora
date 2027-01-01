import { articuloIndefinidoRotulo, pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { PlaneadorCalendario } from "@/features/planeador/components/calendario/planeador-calendario"
import { todayDateOnly } from "@/features/academic-management/commons/utils/fechas"
import { useAgendaRangoQuery } from "@/features/portal/academico/api/query/use-agenda-queries"
import type { ContextoAcademico } from "@/features/portal/academico/api/types"
import { useAgendaCalendarioVista } from "@/features/portal/academico/agenda/hooks/use-agenda-calendario-vista"
import { datosCalendarioPortal, toActividadCalendarioPortal } from "@/features/portal/academico/utils/agenda"


/** Calendario del Planeador en solo lectura con las actividades asignadas al estudiante. */
export function CalendarioAgenda({
  matriculaId,
  contexto,
  onAbrir,
}: {
  matriculaId: number
  contexto: ContextoAcademico
  onAbrir: (id: number) => void
}) {
  const vista = useAgendaCalendarioVista()
  const rotulo = contexto.rotuloEjecucion
  const singular = rotulo.toLowerCase()
  const plural = pluralizarRotulo(singular)
  const { data = [], error } = useAgendaRangoQuery(matriculaId, vista.rango.desde, vista.rango.hasta)
  const hoy = todayDateOnly()
  const datos = datosCalendarioPortal(
    data.map((a) => toActividadCalendarioPortal(a, hoy)),
    error,
  )
  return (
    <PlaneadorCalendario
      vista={vista}
      datos={datos}
      sinContadores
      estado={undefined}
      onEstado={() => {}}
      periodos={contexto.periodos.map((p) => ({ id: p.id, nombre: p.nombre, startDate: p.desde, endDate: p.hasta }))}
      etiquetaActividades={pluralizarRotulo(rotulo)}
      textoVacio={`No hay ${plural} en este rango.`}
      ayuda={`Pulse ${articuloIndefinidoRotulo(rotulo)} ${singular} para ver su detalle y su resultado. Solo se muestran los días de lunes a viernes.`}
      onAbrirActividad={onAbrir}
    />
  )
}
