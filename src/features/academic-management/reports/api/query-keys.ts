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

  formativo: () => [...informesKeys.all, "formativo"] as const,
  formativoListado: (params: object) => [...informesKeys.formativo(), "listado", params] as const,

  observacion: () => [...informesKeys.all, "observacion"] as const,
  observacionFuentes: (params: object) => [...informesKeys.observacion(), "fuentes", params] as const,

  adscripcion: () => [...informesKeys.all, "adscripcion"] as const,
  adscripcionGrupo: (params: object) => [...informesKeys.adscripcion(), params] as const,

  externa: () => [...informesKeys.all, "externa"] as const,
  externaPlanilla: (params: object) => [...informesKeys.externa(), "planilla", params] as const,
  externaHistorial: (params: object) => [...informesKeys.externa(), "historial", params] as const,
}
