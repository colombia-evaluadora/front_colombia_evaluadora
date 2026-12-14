import type { OpcionEstadistica } from "@/features/academic-management/reports/api/types/estadistica"
import { etiquetarOpciones } from "@/features/academic-management/reports/utils/estadistica-titulo"

export const MOSTRAR_TABLA = "TABLA"
export const MOSTRAR_RANKING = "RANKING_REPROBACION"
export const MOSTRAR_CAJA = "DIAGRAMA_CAJA"

const porTipo = (opciones: OpcionEstadistica[], tipo: OpcionEstadistica["tipo"]) =>
  opciones.filter((o) => o.tipo === tipo).sort((a, b) => a.orden - b.orden)

/** Reparte las filas de `/planeador/estadistica/opciones` por filtro y resuelve «Agrupar por» y «Mostrar». */
export function repartirOpciones(opciones: OpcionEstadistica[], mostrarElegido?: string) {
  const mostrar = porTipo(opciones, "MOSTRAR")
  return {
    // Con períodos de varios años académicos, «PE1» se repite: se antepone de cuál es.
    periodos: etiquetarOpciones(porTipo(opciones, "PERIODO_EVALUACION"), ["periodo_academico"]),
    grupos: porTipo(opciones, "GRUPO"),
    agrupar: porTipo(opciones, "AGRUPAR_POR")[0],
    mostrar,
    forma: mostrar.find((o) => o.valor === mostrarElegido) ?? mostrar.find((o) => o.valor === MOSTRAR_TABLA) ?? mostrar[0],
  }
}
