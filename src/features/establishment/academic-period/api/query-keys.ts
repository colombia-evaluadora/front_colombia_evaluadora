// Única fuente de keys del feature. Sin raíz común: otros features usan los valores;
// `x.all` es prefijo de todas las lecturas de `x`. `enabled` no va en la key.

type WithEnabled = { enabled?: boolean }

const withoutEnabled = <P extends WithEnabled>(params: P) => {
  const { enabled: _enabled, ...key } = params
  return key
}

const academicPeriodsAll = ["academic-periods"] as const
const academicPeriodAll = ["academic-period"] as const
const academicCalendarAll = ["academic-calendar"] as const
const areaSubjectsAll = ["area-subjects"] as const
const academicAssignmentsAll = ["academic-assignments"] as const
const assignmentSubjectsAll = ["assignment-subjects"] as const
const assignmentTeachersAll = ["assignment-teachers"] as const
const studyPlanAvailableAll = ["study-plan-available"] as const
const especialidadesAll = ["especialidades"] as const
const evaluationCriteriaAll = ["evaluation-criteria"] as const
const evaluationPeriodsAll = ["evaluation-periods"] as const
const gradeGroupsAll = ["grade-groups"] as const
const gradesAll = ["grades"] as const
const horarioAll = ["horario"] as const
const periodAreasAll = ["period-areas"] as const
const promotionCriteriaAll = ["promotion-criteria"] as const
const ratingScalesAll = ["rating-scales"] as const
const studyPlansAll = ["study-plans"] as const
const subjectDetailsAll = ["subject-details"] as const
const subjectsAll = ["subjects"] as const
const teacherAssignmentsAll = ["teacher-assignments"] as const

export const academicPeriodKeys = {
  academicPeriods: {
    /** Prefijo de la lista, los años lectivos, el ciclo anterior y el contexto. */
    all: academicPeriodsAll,
    list: <P>(params: P) => [...academicPeriodsAll, params] as const,
    schoolYears: () => [...academicPeriodsAll, "school-years"] as const,
    previousCycle: <P>(params: P) => [...academicPeriodsAll, "previous-cycle", params] as const,
    context: <P>(params: P) => [...academicPeriodsAll, "context", params] as const,
  },
  academicPeriod: {
    all: academicPeriodAll,
    detail: (id: number) => [...academicPeriodAll, id] as const,
    permisoGuardado: (id: number | "none") => [...academicPeriodAll, id, "permiso-guardado"] as const,
  },
  areaSubjects: {
    all: areaSubjectsAll,
    list: <P extends WithEnabled>(params: P) => [...areaSubjectsAll, withoutEnabled(params)] as const,
  },
  academicAssignments: {
    all: academicAssignmentsAll,
    byPeriod: (academicPeriodId: number) => [...academicAssignmentsAll, academicPeriodId] as const,
  },
  assignmentSubjects: {
    all: assignmentSubjectsAll,
    byPeriod: (academicPeriodId: number) => [...assignmentSubjectsAll, academicPeriodId] as const,
  },
  assignmentTeachers: {
    all: assignmentTeachersAll,
    list: <P>(params: P) => [...assignmentTeachersAll, params] as const,
  },
  /** Asignaturas disponibles para agregar al plan de estudio de un grado. */
  studyPlanAvailable: {
    all: studyPlanAvailableAll,
    byGrade: (gradeId?: number, academicPeriodId?: number) =>
      [...studyPlanAvailableAll, gradeId, academicPeriodId] as const,
  },
  especialidades: {
    all: especialidadesAll,
    byPeriod: (academicPeriodId?: number) => [...especialidadesAll, academicPeriodId] as const,
  },
  evaluationCriteria: {
    all: evaluationCriteriaAll,
    byPeriod: (academicPeriodId: number) => [...evaluationCriteriaAll, academicPeriodId] as const,
  },
  evaluationPeriods: {
    all: evaluationPeriodsAll,
    list: <P extends WithEnabled>(params: P) =>
      [...evaluationPeriodsAll, withoutEnabled(params)] as const,
    deletePreview: (id: number) => [...evaluationPeriodsAll, "delete-preview", id] as const,
  },
  gradeGroups: {
    all: gradeGroupsAll,
    list: <P extends WithEnabled>(params: P) => [...gradeGroupsAll, withoutEnabled(params)] as const,
    dependencies: (id: number) => [...gradeGroupsAll, "dependencies", id] as const,
    modoAsistencia: (id: number | "none") => [...gradeGroupsAll, "modo-asistencia", id] as const,
  },
  grades: {
    all: gradesAll,
    list: <P>(params: P) => [...gradesAll, params] as const,
    dependencies: (id: number) => [...gradesAll, "dependencies", id] as const,
    cupoContratado: (id: number | "none") => [...gradesAll, "cupo-contratado", id] as const,
    maximoGrupo: (id: number | "none") => [...gradesAll, "maximo-grupo", id] as const,
  },
  gradeRotulos: {
    byGrade: (gradeId?: number) => ["grade-rotulos-referente", gradeId] as const,
  },
  academicCalendar: {
    all: academicCalendarAll,
    byPeriod: (academicPeriodId: number) => [...academicCalendarAll, academicPeriodId] as const,
    plazoAviso: (academicPeriodId: number) =>
      [...academicCalendarAll, academicPeriodId, "plazo-aviso-asistencia"] as const,
  },
  horario: {
    all: horarioAll,
    byGrade: (gradeId?: number) => [...horarioAll, gradeId] as const,
  },
  periodAreas: {
    all: periodAreasAll,
    byPeriod: (academicPeriodId?: number) => [...periodAreasAll, academicPeriodId] as const,
  },
  promotionCriteria: {
    all: promotionCriteriaAll,
    byPeriod: (academicPeriodId: number, gradeId?: number) =>
      [...promotionCriteriaAll, academicPeriodId, gradeId] as const,
  },
  ratingScales: {
    all: ratingScalesAll,
    list: <P>(params: P) => [...ratingScalesAll, params] as const,
  },
  studyPlans: {
    all: studyPlansAll,
    list: <P extends WithEnabled>(params: P) => [...studyPlansAll, withoutEnabled(params)] as const,
    removePreview: (id: number) => [...studyPlansAll, "remove-preview", id] as const,
  },
  subjectDetails: {
    all: subjectDetailsAll,
    byPeriod: (academicPeriodId?: number) => [...subjectDetailsAll, academicPeriodId] as const,
    // Regla 41: planes y criterios que impiden eliminarla del catálogo.
    dependencias: (subjectId: number | "none") => [...subjectDetailsAll, "dependencias", subjectId] as const,
  },
  subjects: {
    all: subjectsAll,
    byPeriod: (academicPeriodId?: number) => [...subjectsAll, academicPeriodId] as const,
  },
  teacherAssignments: {
    all: teacherAssignmentsAll,
    detail: (academicPeriodId: number, funcionarioId: string) =>
      [...teacherAssignmentsAll, academicPeriodId, funcionarioId] as const,
  },

  // Catálogos (una sola key, `staleTime` largo; `generalAreas` sí se invalida
  // al borrar un área/asignatura).
  curriculumNodes: () => ["curriculum-nodes"] as const,
  generalAreas: () => ["general-areas"] as const,
  sedeOptions: () => ["sedes", "options"] as const,
  teachingLevels: () => ["teaching-levels"] as const,
} as const
