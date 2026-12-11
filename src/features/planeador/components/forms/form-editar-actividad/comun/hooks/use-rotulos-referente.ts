import { createContext, useContext } from "react"
import { useSelector } from "@tanstack/react-form"

import { pluralizarRotulo } from "@/features/academic-management/commons/utils/rotulos"
import { useReferenteCurricularQuery } from "@/features/planeador/api/query/use-referente-curricular-query"
import { useRotuloActividadQuery } from "@/features/planeador/api/query/use-rotulo-actividad-query"
import { useUnidadReferenteQuery } from "@/features/planeador/api/query/use-unidad-referente-query"
import { useUnidadesTabsQuery } from "@/features/planeador/api/query/use-unidades-tabs-query"
import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import type { FormActividad } from "@/features/planeador/components/forms/form-editar-actividad/comun/types"
import {
  ROTULOS_POR_DEFECTO,
  armarRotulos,
  type RotulosReferente,
} from "@/features/planeador/components/forms/form-editar-actividad/comun/lib/rotulos-texto"
import { resolverRotuloUnidad } from "@/features/planeador/lib/unidad-instrumento-label"

/**
 * Fuente única de los rótulos del referente vigente para todo el formulario (unidad, actividad, área,
 * enunciado y evidencia). Se resuelve por grado, asignatura y unidad del form; mientras carga, valores por defecto.
 */
export function useRotulosReferente(
  form: FormActividad,
  unidades: UnidadTematica[],
  /** Rótulo de la pestaña (`?rotulo=`) mientras no se resuelve el del grado. */
  actividadDePestana?: string,
): RotulosReferente {
  const actividadGuardada = useSelector(form.store, (state) => state.values.rotuloEjecucion)
  const gradoId = useSelector(form.store, (state) => state.values.gradoId) ?? undefined
  const asignaturaId = useSelector(form.store, (state) => state.values.asignaturaId) ?? undefined
  const unidadId = useSelector(form.store, (state) => state.values.unidad.id) || undefined

  const { data: tabs } = useUnidadesTabsQuery()
  const { data: unidadReferente } = useUnidadReferenteQuery(unidadId)
  const { data: rotuloActividad } = useRotuloActividadQuery(gradoId, asignaturaId)
  const { data: referente } = useReferenteCurricularQuery(gradoId, asignaturaId)

  const unidad = tabs || unidadReferente ? resolverRotuloUnidad(unidadReferente?.id, gradoId, tabs) : undefined
  // `ROTULO_AREA` llega en el listado de unidades: la elegida, o la de cualquiera del mismo grado.
  const area =
    unidades.find((u) => u.id === unidadId)?.rotuloArea ??
    unidades.find((u) => u.rotuloArea && (gradoId == null || u.gradoId === gradoId))?.rotuloArea
  const actividad = rotuloActividad?.rotulo ?? actividadGuardada ?? actividadDePestana

  return armarRotulos({
    unidad,
    unidadPlural: unidad ? pluralizarRotulo(unidad) : undefined,
    actividad,
    actividadPlural: actividad ? pluralizarRotulo(actividad) : undefined,
    area,
    nivel1: referente?.tieneReferente ? referente.nivel1Etiqueta : undefined,
    nivel2: referente?.tieneReferente ? referente.nivel2Etiqueta : undefined,
  })
}

export const RotulosReferenteContext = createContext<RotulosReferente>(ROTULOS_POR_DEFECTO)

/** Rótulos del referente vigente para cualquier sección del formulario (dentro del `Provider` del form). */
export function useRotulos(): RotulosReferente {
  return useContext(RotulosReferenteContext)
}
