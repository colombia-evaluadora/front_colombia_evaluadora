import type { QueryClient } from "@tanstack/react-query"

import { selectCategoryQueryKey, type SelectCategoryRow } from "@/features/establishment/academic-period/api/query/fetch-select-category"
import type { ActividadCalendario } from "@/features/planeador/api/query/use-actividades-calendario-query"
import type { ActividadesStatsCounts } from "@/features/planeador/api/query/use-actividades-stats-query"
import type { Actividad } from "@/features/planeador/api/types/actividad"

/**
 * Planeador sin conexión: el rail, el calendario y el resumen se arman filtrando en el equipo el
 * listado completo que dejó «Preparar» (`miasTodas` de cada pestaña), con las mismas reglas que el
 * backend (`fn_actividad_listar_interno` V526, `fn_actividad_calendario` V528). Así cualquier
 * búsqueda, estado, instrumento, día, mes o pestaña dentro de lo descargado se ve sin red; antes
 * cada combinación era una query propia que nadie había preparado.
 */
export interface FiltrosLocales {
  search?: string
  /** CSV de estados derivados (`PENDIENTE_POR_EVALUAR,…`). */
  estados?: string
  /** Nombre del instrumento elegido (el filtro de la URL es su `pk_lista_valor`). */
  instrumentoNombre?: string | null
}

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()

/** `p_search` matchea título (y descripción), nivel/unidad o nombre del instrumento, con ILIKE. */
export function filtrarActividades(actividades: Actividad[], { search, estados, instrumentoNombre }: FiltrosLocales): Actividad[] {
  const texto = search?.trim() ? normalizar(search.trim()) : null
  const lista = estados ? new Set(estados.split(",").map((e) => e.trim()).filter(Boolean)) : null
  const instrumento = instrumentoNombre ? normalizar(instrumentoNombre) : null
  return actividades.filter((a) => {
    if (texto) {
      const campos = [a.nombre, a.unidad?.nombre, a.instrumento].filter(Boolean).map((c) => normalizar(String(c)))
      if (!campos.some((c) => c.includes(texto))) return false
    }
    if (lista && !(a.estadoDerivado && lista.has(a.estadoDerivado))) return false
    if (instrumento && normalizar(a.instrumento ?? "") !== instrumento) return false
    return true
  })
}

/** Celdas del mes: una por actividad que se solapa con el rango, anclada en su inicio (o su cierre). */
export function calendarioLocal(actividades: Actividad[], desde: string, hasta: string): ActividadCalendario[] {
  return actividades
    .filter((a) => (a.fechaInicio || a.fechaCierre) <= hasta && (a.fechaCierre || a.fechaInicio) >= desde)
    .map((a) => ({
      fecha: a.fechaInicio || a.fechaCierre,
      fechaInicio: a.fechaInicio,
      fechaCierre: a.fechaCierre,
      id: a.id,
      titulo: a.nombre,
      status: a.status,
      gradoGrupo: a.gradoGrupo,
      docenteId: a.docenteId,
      docenteNombre: a.docenteNombre,
      esPropia: a.esPropia,
    }))
}

export function statsLocales(actividades: Actividad[]): ActividadesStatsCounts {
  const c: ActividadesStatsCounts = {
    programada: 0,
    "en-curso": 0,
    "por-calificar": 0,
    retrasada: 0,
    completada: 0,
    asistenciasPendientes: null,
  }
  for (const a of actividades) c[a.status] += 1
  return c
}

/** Nombre del instrumento por su `pk_lista_valor`, desde el catálogo guardado; `undefined` si no está. */
export function nombreInstrumento(queryClient: QueryClient, pk: number | undefined): string | null | undefined {
  if (pk == null) return null
  const filas = queryClient.getQueryData<SelectCategoryRow[]>(selectCategoryQueryKey("INSTRUMENTO_EVALUACION"))
  return filas?.find((f) => f.pk_lista_valor === pk)?.nombre
}
