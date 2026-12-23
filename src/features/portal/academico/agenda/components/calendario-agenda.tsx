import { PlaneadorCalendario } from "@/features/planeador/components/calendario/planeador-calendario"
import { todayDateOnly } from "@/features/academic-management/commons/utils/fechas"
import { useAgendaRangoQuery } from "@/features/portal/academico/api/query/use-agenda-queries"
import type { ContextoAcademico } from "@/features/portal/academico/api/types"
import { useAgendaCalendarioVista } from "@/features/portal/academico/agenda/hooks/use-agenda-calendario-vista"
import { datosCalendarioPortal, toActividadCalendarioPortal } from "@/features/portal/academico/utils/agenda"

const AYUDA = "Pulse una actividad para ver su detalle y su resultado. Solo se muestran los días de lunes a viernes."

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
      estado={undefined}
      onEstado={() => {}}
      periodos={contexto.periodos.map((p) => ({ id: p.id, nombre: p.nombre, startDate: p.desde, endDate: p.hasta }))}
      etiquetaActividades={contexto.formativo ? "Actividades y experiencias" : "Actividades"}
      textoVacio="No hay actividades en este rango."
      ayuda={AYUDA}
      onAbrirActividad={onAbrir}
    />
  )
}
