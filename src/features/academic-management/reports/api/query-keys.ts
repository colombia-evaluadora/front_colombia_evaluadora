/**
 * Fuente única de las keys nuevas de Informes. Cada nivel extiende al anterior:
 * invalidar `informesKeys.cierre()` alcanza a las tres lecturas de cierre.
 * Las keys de `grupo`, `planilla`, `historial` y alertas viejas siguen en sus
 * hooks con el mismo prefijo `["informes", ...]`.
 */
export const informesKeys = {
  all: ["informes"] as const,

  definitivas: () => [...informesKeys.all, "definitivas"] as const,
  previsualizar: (params: object) => [...informesKeys.definitivas(), "previsualizar", params] as const,

  pendientes: () => [...informesKeys.all, "pendientes"] as const,
  pendientesResumen: (params: object) => [...informesKeys.pendientes(), "resumen", params] as const,
  pendientesResponsables: (params: object) => [...informesKeys.pendientes(), "responsables", params] as const,
  pendientesEstudiantes: (params: object) => [...informesKeys.pendientes(), "estudiantes", params] as const,

  homologada: () => [...informesKeys.all, "homologada"] as const,
  homologadaOrigen: (params: object) => [...informesKeys.homologada(), "origen", params] as const,

  cierre: () => [...informesKeys.all, "cierre"] as const,
  cierreDefinitivasPendientes: (params: object) => [...informesKeys.cierre(), "definitivas-pendientes", params] as const,
  cierreHabilitacionesPendientes: (params: object) =>
    [...informesKeys.cierre(), "habilitaciones-pendientes", params] as const,
  cierreSinNotaFinal: (params: object) => [...informesKeys.cierre(), "sin-nota-final", params] as const,
}
