export type PestanaModeracion = "reportes" | "suspensiones" | "configuracion"

/**
 * Pestañas del diálogo de Moderación según la política (SSO #1027): Reportes solo para quien revisa
 * (Supervisor de sede); Suspensiones y Configuración solo para el Administrador del establecimiento. El
 * Supervisor de sede no tiene Suspensiones: suspende desde la conversación reportada (Comunicaciones 4.7).
 */
export function pestanasModeracion(p: {
  esAdministrador: boolean
  puedeSuspender: boolean
  puedeRevisarReportes: boolean
}): [PestanaModeracion, string][] {
  const pestanas: [PestanaModeracion, string][] = []
  if (p.puedeRevisarReportes) pestanas.push(["reportes", "Reportes"])
  if (p.esAdministrador && p.puedeSuspender) pestanas.push(["suspensiones", "Suspensiones"])
  if (p.esAdministrador) pestanas.push(["configuracion", "Configuración de la mensajería"])
  return pestanas
}
