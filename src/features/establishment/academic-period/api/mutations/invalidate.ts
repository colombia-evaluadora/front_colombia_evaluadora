import type { QueryClient } from "@tanstack/react-query"

import { academicPeriodKeys } from "@/features/establishment/academic-period/api/query-keys"

// Keys a invalidar por entidad. Las usan el `onSuccess` de cada hook y el
// `invalidates` de su `encolable`, para que el reenvío offline refresque lo mismo.

type Key = readonly unknown[]

const subjectKeys: Key[] = [
  academicPeriodKeys.areaSubjects.all,
  academicPeriodKeys.subjects.all,
  academicPeriodKeys.periodAreas.all,
  academicPeriodKeys.subjectDetails.all,
  academicPeriodKeys.studyPlanAvailable.all,
]

export const relatedKeys = {
  academicPeriod: [academicPeriodKeys.academicPeriods.all, academicPeriodKeys.academicPeriod.all],
  evaluationPeriod: [academicPeriodKeys.evaluationPeriods.all],
  grade: [academicPeriodKeys.grades.all],
  // El director del grupo re-sincroniza asignaciones de preescolar (V285).
  gradeGroup: [
    academicPeriodKeys.gradeGroups.all,
    academicPeriodKeys.assignmentSubjects.all,
    academicPeriodKeys.teacherAssignments.all,
  ],
  // Gestión Académica y el pool anterior leen de las dos últimas.
  academicAssignment: [
    academicPeriodKeys.academicAssignments.all,
    academicPeriodKeys.teacherAssignments.all,
    academicPeriodKeys.assignmentSubjects.all,
  ],
  ratingScale: [academicPeriodKeys.ratingScales.all],
  enfasis: [academicPeriodKeys.especialidades.all],
  // En preescolar el backend arma el horario al guardar el plan (V437).
  studyPlan: [
    academicPeriodKeys.studyPlans.all,
    academicPeriodKeys.studyPlanAvailable.all,
    academicPeriodKeys.assignmentSubjects.all,
    academicPeriodKeys.teacherAssignments.all,
    academicPeriodKeys.horario.all,
  ],
  subject: subjectKeys,
  areaSubject: [
    ...subjectKeys,
    academicPeriodKeys.especialidades.all,
    academicPeriodKeys.studyPlans.all,
    academicPeriodKeys.generalAreas(),
  ],
} satisfies Record<string, Key[]>

function invalidateAll(queryClient: QueryClient, keys: Key[]) {
  return Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
}

export const invalidateAcademicPeriodRelated = (qc: QueryClient) =>
  invalidateAll(qc, relatedKeys.academicPeriod)
export const invalidateEvaluationPeriodRelated = (qc: QueryClient) =>
  invalidateAll(qc, relatedKeys.evaluationPeriod)
export const invalidateGradeRelated = (qc: QueryClient) => invalidateAll(qc, relatedKeys.grade)
export const invalidateGradeGroupRelated = (qc: QueryClient) =>
  invalidateAll(qc, relatedKeys.gradeGroup)
export const invalidateAcademicAssignmentRelated = (qc: QueryClient) =>
  invalidateAll(qc, relatedKeys.academicAssignment)
export const invalidateRatingScaleRelated =(qc: QueryClient) =>
  invalidateAll(qc, relatedKeys.ratingScale)
export const invalidateEnfasisRelated = (qc: QueryClient) => invalidateAll(qc, relatedKeys.enfasis)
export const invalidateStudyPlanRelated = (qc: QueryClient) =>
  invalidateAll(qc, relatedKeys.studyPlan)
export const invalidateSubjectRelated = (qc: QueryClient) => invalidateAll(qc, relatedKeys.subject)
export const invalidateAreaSubjectRelated = (qc: QueryClient) =>
  invalidateAll(qc, relatedKeys.areaSubject)
