import type { Opcion } from "@/features/gestion-estudiantil/commons/utils/opcion"
import type { OpcionPeriodo, OpcionPeriodoAcademico } from "@/features/gestion-estudiantil/prevencion/api/types"

function opciones<T extends { fk_tsede: number; sede_nombre?: string; nombre: string }>(filas: T[], sede: string, id: (f: T) => number): Opcion[] {
  const propias = sede ? filas.filter((f) => String(f.fk_tsede) === sede) : filas
  const variasSedes = new Set(propias.map((f) => f.fk_tsede)).size > 1
  return [...new Map(propias.map((f) => [id(f), f])).values()].map((f) => ({
    value: String(id(f)),
    label: variasSedes && f.sede_nombre ? `${f.nombre} · ${f.sede_nombre}` : f.nombre,
  }))
}

/** Períodos de la sede elegida; sin sede y con varias, cada uno dice la suya. */
export const opcionesPeriodoEvaluacion = (filas: OpcionPeriodo[], sede = "") => opciones(filas, sede, (p) => p.fk_tperiodo_evaluacion)

export const opcionesPeriodoAcademico = (filas: OpcionPeriodoAcademico[], sede = "") => opciones(filas, sede, (p) => p.fk_tperiodo_academico)
