const all = ["licencia"] as const

export const licenciaKeys = {
  all,
  entorno: [...all, "entorno"] as const,
  consultaCreacion: [...all, "consulta-creacion"] as const,
  /** Solo con mocks: escenarios del selector «Licencia (solo datos de prueba)». */
  mockEscenarios: [...all, "mock-escenarios"] as const,
  detalle: [...all, "detalle"] as const,
  rutasNoIncluidas: [...all, "rutas-no-incluidas"] as const,
} as const
