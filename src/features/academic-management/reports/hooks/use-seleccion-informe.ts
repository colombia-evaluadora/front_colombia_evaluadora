import * as React from "react"

import {
  marcaKey,
  sinMarcasDe,
  type MarcasPeriodo,
} from "@/features/academic-management/reports/utils/periodos-marcados"

/** Estudiantes seleccionados y checks de período («Pe»), por grupo; los métodos actúan sobre el grupo activo. */
export function useSeleccionInforme(grupoActivoId: number, periodosReales: number[]) {
  const [seleccionPorGrupo, setSeleccionPorGrupo] = React.useState<Record<number, Set<number>>>({})
  const [marcasPorGrupo, setMarcasPorGrupo] = React.useState<Record<number, MarcasPeriodo>>({})

  const seleccionActiva = seleccionPorGrupo[grupoActivoId] ?? new Set<number>()
  // Checks de período (columna "Pe"): solo aplican con varios períodos a la vista.
  const mostrarMarcas = periodosReales.length > 1
  const marcasActivas = mostrarMarcas
    ? (marcasPorGrupo[grupoActivoId] ?? new Set<string>())
    : new Set<string>()

  function toggleEstudiante(matriculaId: number) {
    const estaba = seleccionActiva.has(matriculaId)
    setSeleccionPorGrupo((prev) => {
      const next = new Set(prev[grupoActivoId] ?? [])
      if (next.has(matriculaId)) next.delete(matriculaId)
      else next.add(matriculaId)
      return { ...prev, [grupoActivoId]: next }
    })
    // Al deseleccionar se limpian sus checks de período.
    if (estaba) {
      setMarcasPorGrupo((prev) => ({
        ...prev,
        [grupoActivoId]: sinMarcasDe(prev[grupoActivoId] ?? new Set(), matriculaId),
      }))
    }
  }

  function seleccionarTodos(matriculaIds: number[]) {
    const actual = seleccionActiva
    const todosMarcados = matriculaIds.length > 0 && matriculaIds.every((id) => actual.has(id))
    setSeleccionPorGrupo((prev) => ({
      ...prev,
      [grupoActivoId]: todosMarcados ? new Set() : new Set(matriculaIds),
    }))
    if (todosMarcados) setMarcasPorGrupo((prev) => ({ ...prev, [grupoActivoId]: new Set() }))
  }

  function quitarSeleccion() {
    setSeleccionPorGrupo((prev) => ({ ...prev, [grupoActivoId]: new Set() }))
    setMarcasPorGrupo((prev) => ({ ...prev, [grupoActivoId]: new Set() }))
  }

  function toggleMarca(matriculaId: number, periodoId: number) {
    setMarcasPorGrupo((prev) => {
      const next = new Set(prev[grupoActivoId] ?? [])
      const key = marcaKey(matriculaId, periodoId)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return { ...prev, [grupoActivoId]: next }
    })
  }

  /** "Ir a consolidar": selecciona solo los pendientes y marca su período. */
  function irAConsolidar(pendientes: { matriculaId: number; periodoId: number }[]) {
    setSeleccionPorGrupo((prev) => ({
      ...prev,
      [grupoActivoId]: new Set(pendientes.map((p) => p.matriculaId)),
    }))
    setMarcasPorGrupo((prev) => ({
      ...prev,
      [grupoActivoId]: new Set(pendientes.map((p) => marcaKey(p.matriculaId, p.periodoId))),
    }))
  }

  return {
    seleccionActiva,
    marcasActivas,
    mostrarMarcas,
    toggleEstudiante,
    seleccionarTodos,
    quitarSeleccion,
    toggleMarca,
    irAConsolidar,
  }
}
