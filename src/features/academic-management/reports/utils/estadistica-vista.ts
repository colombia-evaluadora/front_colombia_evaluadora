import { PERIODO_FINAL_ID } from "@/features/academic-management/reports/api/types"

export type TipoVista =
  | "tabla"
  | "grafico"
  | "transicion"
  | "seleccion"
  | "ranking"
  | "estudiantes"
  | "actividades"
  | "caja"
  | "dispersion"
  | "sinVista"

export type EndpointEstadistica =
  | "tabla"
  | "ranking"
  | "caja"
  | "actividades"
  | "transicion"
  | "dispersion"
  | "evolucion"

export interface EntradaVista {
  forma: string
  agrupar: string
  grupos: number[]
  periodos: number[]
  desglosar: boolean
  niveles: number
  genero: boolean
  estudiantes: boolean
}

export interface Vista {
  tipo: TipoVista
  endpoint: EndpointEstadistica | null
  /** Los `FILTERS` del POST de pantalla; la exportación manda los mismos. */
  filtros: Record<string, unknown>
}

/** Qué se ve con esa combinación de «Mostrar», «Agrupar por» e interruptores, y con qué consulta. */
export function resolverVista(e: EntradaVista): Vista {
  const seleccion = { FK_TGRUPOS: e.grupos, PERIODOS: e.periodos }
  const ranking = (forma: string) => ({
    ...seleccion,
    AGRUPAR: e.agrupar,
    FORMA: forma,
    INCLUIR_ESTUDIANTES: e.estudiantes,
    POR_GENERO: e.genero,
  })
  const vista = (tipo: TipoVista, endpoint: EndpointEstadistica | null, filtros: Record<string, unknown> = seleccion): Vista => ({
    tipo,
    endpoint,
    filtros,
  })

  if (e.forma === "DISPERSION") return vista("dispersion", "dispersion", { ...seleccion, POR_ESTUDIANTE: e.estudiantes })
  if (e.forma === "DIAGRAMA_CAJA") return vista("caja", "caja", { ...seleccion, AGRUPAR: e.agrupar })
  if (e.agrupar === "ACTIVIDAD") {
    return e.forma === "GRAFICO" ? vista("sinVista", null) : vista("actividades", "actividades")
  }
  if (e.forma === "RANKING_PROMEDIO" || e.forma === "RANKING_REPROBACION") {
    return vista(e.estudiantes ? "estudiantes" : "ranking", "ranking", ranking(e.forma))
  }
  if (e.forma === "GRAFICO") {
    return vista("grafico", "tabla", { ...seleccion, AGRUPAR: e.agrupar, DESGLOSAR: false, NIVELES: null, POR_GENERO: false })
  }
  if (e.forma !== "TABLA") return vista("sinVista", null)
  if (e.estudiantes) {
    return vista("seleccion", "ranking", { ...ranking("RANKING_PROMEDIO"), POR_GENERO: false })
  }
  const periodosReales = e.periodos.filter((id) => id !== PERIODO_FINAL_ID)
  if (e.agrupar === "GRUPO" && periodosReales.length >= 2 && !e.desglosar && !e.genero) {
    return vista("transicion", "transicion")
  }
  return vista("tabla", "tabla", {
    ...seleccion,
    AGRUPAR: e.agrupar,
    DESGLOSAR: e.desglosar,
    NIVELES: e.desglosar ? e.niveles : null,
    POR_GENERO: e.genero,
  })
}
