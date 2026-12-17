import type { GradeFormInput } from "@/features/establishment/academic-period/api/schema"
import type { AcademicPeriodDetail } from "@/features/establishment/academic-period/api/types/academic-period"
import { getRecesoTimes } from "@/features/establishment/academic-period/utils/recesos"

export type GradeSchedule = Pick<
  GradeFormInput,
  "scheduleStartTime" | "scheduleEndTime" | "defaultBlocksCount" | "breaks"
>

/** Horario de la jornada del período: el grado lo usa salvo que tenga horario propio (Regla 87). */
export function periodScheduleOf(period: AcademicPeriodDetail | undefined): GradeSchedule {
  return {
    scheduleStartTime: period?.config.scheduleStartTime ?? "",
    scheduleEndTime: period?.config.scheduleEndTime ?? "",
    defaultBlocksCount: period?.config.defaultBlocksCount ?? null,
    breaks: period?.config.breaks ?? [],
  }
}

/** Valores de un grado nuevo: con grado siguiente y la jornada del período como continuidad (Regla 88). */
export function newGradeDefaults(periodJornadaId: number | undefined, schedule: GradeSchedule): GradeFormInput {
  return {
    teachingLevelId: 0,
    nombre: "",
    tieneGradoSiguiente: true,
    gradoSiguiente: "",
    jornadasContinuidad: periodJornadaId ? [periodJornadaId] : [],
    personalizarHorario: false,
    ...schedule,
  }
}

/** Cuerpo de crear y modificar grado a partir del formulario. */
export function toGradePayload(value: GradeFormInput, jornadas: { id: number; name: string }[]) {
  return {
    nombre: value.nombre,
    grado: value.nombre,
    teachingLevelId: value.teachingLevelId,
    tieneGradoSiguiente: value.tieneGradoSiguiente,
    gradoSiguiente: value.tieneGradoSiguiente ? value.gradoSiguiente : undefined,
    jornadasContinuidad: value.tieneGradoSiguiente
      ? jornadas.filter((j) => value.jornadasContinuidad.includes(j.id)).map((j) => ({ id: j.id, name: j.name }))
      : [],
    personalizarHorario: value.personalizarHorario,
    horaInicio: value.scheduleStartTime,
    horaFin: value.scheduleEndTime,
    bloques: value.defaultBlocksCount,
    recesos: value.breaks,
  }
}

/** «06:00 a 12:00 · 6 bloques · Recreo 08:45–09:15» */
export function describeSchedule(s: GradeSchedule): string {
  const times = getRecesoTimes(s.scheduleStartTime, s.scheduleEndTime, s.defaultBlocksCount, s.breaks)
  return [
    s.scheduleStartTime && s.scheduleEndTime ? `${s.scheduleStartTime} a ${s.scheduleEndTime}` : null,
    s.defaultBlocksCount ? `${s.defaultBlocksCount} bloques` : null,
    ...s.breaks.map((b, i) => (times[i] ? `${b.label} ${times[i].startTime}–${times[i].endTime}` : null)),
  ]
    .filter(Boolean)
    .join(" · ")
}
