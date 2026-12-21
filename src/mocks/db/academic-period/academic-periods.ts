import type {
  AcademicPeriod,
  AcademicPeriodConfig,
} from "@/features/establishment/academic-period/api/types/academic-period"
import { campusesDb } from "@/mocks/db/campuses"
import { academicPeriodStatusesDb } from "@/mocks/db/academic-period/academic-period-statuses"
import { jornadasDb } from "@/mocks/db/academic-period/jornadas"

// Las sedes del modulo de periodo académico ahora son las mismas que
// `campusesDb` (modulo de establecimientos).
export { campusesDb as sedesLookup } from "@/mocks/db/campuses"

/**
 * Periodos sembrados.
 *
 * Antes esto arrancaba vacío y todo se creaba desde la UI. El problema es que
 * la base del mock vive en memoria: cada recarga dura la reinicia, así que la
 * lista volvía a quedar vacía y con ella todo lo que cuelga de un periodo
 * —periodos de evaluación, grados, grupos, plan de asignaturas, escalas,
 * criterios, horarios, asignaciones— quedaba inalcanzable sin volver a crear
 * un periodo a mano. Con estas filas la pantalla de configuración se puede
 * abrir de entrada, igual que ya pasaba con establecimientos, sedes,
 * funcionarios y auditoría (todos sembrados).
 *
 * Los ids arrancan en 1 y son consecutivos; el alta usa `max(id) + 1`, así que
 * no chocan. Las colecciones hijas siguen vacías a propósito: se llenan desde
 * la propia pantalla de configuración, que es el flujo que se quiere probar.
 */
function seedPeriod(
  id: number,
  sedeIndex: number,
  schoolYearId: number,
  statusId: number,
  startDate: string,
  endDate: string,
  enrollmentDeadline: string,
  reservationEnabled = true,
): AcademicPeriod {
  const sede = campusesDb[sedeIndex % campusesDb.length]
  const status = academicPeriodStatusesDb.find((item) => item.id === statusId)!
  return {
    id,
    sedeId: String(sede.id),
    sedeName: sede.name,
    previousPeriodId: null,
    schoolYearId,
    status: status.key,
    statusId: status.id,
    statusName: status.label,
    startDate,
    endDate,
    enrollmentDeadline,
    minAbsences: null,
    weeksCount: null,
    minFailedSubjects: null,
    name: `Año lectivo ${schoolYearId}`,
    isPrincipal: true,
    // Por defecto los periodos sembrados aceptan reserva de cupos; el toggle
    // del listado lo apaga. Alinear seed con el dominio evita undefined en la
    // columna de badge "Inactivo"/"Activo".
    reservationEnabled,
  }
}

// Períodos del prototipo (E.4.PER.LIS.1), en su orden. Índice de sede: 0 IE Central, 1 Sede 2.
// Estado: 1 Abierto, 2 Cerrado, 3 Inscripciones. El 1 (2027 · Mañana · Anual · C1) es el que
// trae períodos de evaluación, escalas y grados (E.4.EVA.1, E.4.ESC.2). El 7 está reabierto (E.4.PER.LIS.2: Cerrar).
export const academicPeriodsDb: AcademicPeriod[] = [
  seedPeriod(1, 0, 2027, 1, "2027-01-20", "2027-11-30", "2027-02-20"),
  seedPeriod(4, 0, 2027, 1, "2027-01-20", "2027-06-30", "2027-02-20"),
  seedPeriod(5, 0, 2027, 3, "2027-07-01", "2027-11-30", "2027-07-20", false),
  seedPeriod(6, 0, 2027, 1, "2027-01-20", "2027-11-30", "2027-02-20"),
  seedPeriod(2, 1, 2027, 1, "2027-01-20", "2027-11-30", "2027-02-20"),
  { ...seedPeriod(7, 0, 2026, 1, "2026-01-20", "2026-11-30", "2026-02-20"), reopenedUntil: "2027-03-31" },
  seedPeriod(3, 0, 2026, 2, "2026-01-20", "2026-11-30", "2026-02-20"),
]

function seedConfig(
  academicPeriodId: number,
  jornadaId: number,
  scheduleStartTime: string,
  scheduleEndTime: string,
  reservationEnabled = true,
  enrollmentModality: AcademicPeriodConfig["enrollmentModality"] = "ANUAL",
  cycle = 1,
): AcademicPeriodConfig {
  return {
    academicPeriodId,
    jornadaId: jornadasDb.find((item) => item.id === jornadaId)!.id,
    reservationEnabled,
    defaultBlocksCount: 6,
    scheduleStartTime,
    scheduleEndTime,
    // Un solo receso: alcanza para que el editor arranque con algo que mostrar.
    breaks: [{ label: "Recreo", location: "3", durationMinutes: 30 }],
    enrollmentModality,
    cycle,
  }
}

// Jornada: 1 Mañana (06:00 a 12:00), 2 Tarde (12:30 a 18:30); 6 bloques y Recreo tras el 3 (E.4.PER.INF.1).
export const academicPeriodConfigsDb: AcademicPeriodConfig[] = [
  seedConfig(1, 1, "06:00", "12:00"),
  seedConfig(2, 2, "12:30", "18:30"),
  seedConfig(3, 1, "06:00", "12:00"),
  seedConfig(4, 1, "06:00", "12:00", true, "SEMESTRAL", 1),
  seedConfig(5, 1, "06:00", "12:00", false, "SEMESTRAL", 2),
  seedConfig(6, 2, "12:30", "18:30"),
  seedConfig(7, 2, "12:30", "18:30"),
]
