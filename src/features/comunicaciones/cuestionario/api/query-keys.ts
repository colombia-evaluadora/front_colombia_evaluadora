export const cuestionarioEstudianteKeys = {
  all: ["cuestionario-estudiante"] as const,
  inicio: (actividadId: number) => [...cuestionarioEstudianteKeys.all, "inicio", actividadId] as const,
  intento: (pkIntento: number) => [...cuestionarioEstudianteKeys.all, "intento", pkIntento] as const,
}
