const all = ["seguimiento-ensenanza"] as const

export const seguimientoKeys = {
  all,
  lista: <P>(params: P) => [...all, "lista", params] as const,
  opciones: () => [...all, "opciones"] as const,
  parametros: () => [...all, "parametros"] as const,
  agenda: <P>(params: P) => [...all, "agenda", params] as const,
  agendaClases: <P>(params: P) => [...all, "agenda-clases", params] as const,
  agendaResumen: <P>(params: P) => [...all, "agenda-resumen", params] as const,
} as const
