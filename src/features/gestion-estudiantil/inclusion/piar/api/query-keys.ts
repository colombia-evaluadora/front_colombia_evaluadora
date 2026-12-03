export const BASE = "/gestion-estudiantil/inclusion"
export const PIAR = `${BASE}/piar`
export const PROFESIONAL_CARGO = `${BASE}/profesional-cargo`

export const piarKeys = {
  all: ["piar"] as const,
  lista: (params: unknown) => ["piar", "lista", params] as const,
  funcionariosCargo: (matricula: number, search: string) => ["piar", "funcionarios-cargo", matricula, search] as const,
  gradosFiltro: () => ["piar", "grados-filtro"] as const,
  aviso: (sede: string, jornada: string) => ["piar", "aviso", sede, jornada] as const,
  avisoSinProfesional: (buscar: string) => ["piar", "aviso-sin-profesional", buscar] as const,
  avisoSedeSinResponsable: (buscar: string) => ["piar", "aviso-sede-sin-responsable", buscar] as const,
  detalle: (id: number) => ["piar", "detalle", id] as const,
  historial: (id: number) => ["piar", "historial", id] as const,
  versiones: (id: number) => ["piar", "versiones", id] as const,
  escalamiento: (ajuste: number) => ["piar", "escalamiento", ajuste] as const,
  escalamientoFuncionarios: (ajuste: number) => ["piar", "escalamiento", ajuste, "funcionarios"] as const,
  opciones: (id: number, tipo: string, extra?: number) => ["piar", "opciones", id, tipo, extra] as const,
}
