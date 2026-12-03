import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { planeadorKeys } from "@/features/planeador/api/query-keys"

/**
 * `GET /planeador/unidades/:id/actividades-disponibles` (real, colección
 * Postman `planeador-guia-completa`, 1.6) — actividades ACTIVE, sin unidad,
 * de la misma asignatura y (vía su grupo) del mismo grado que la unidad
 * `:id`. Alimenta el modal "Vincular actividad" (`DialogAgregarActividad`),
 * reemplazando el filtro client-side sobre todas las actividades (que
 * comparaba `actividad.unidad.id === unidad.id`, un campo que ni siquiera
 * tiene sentido para una huérfana).
 *
 * Cada fila ya trae `porcentaje_disponible` calculado para esa combinación
 * (unidad, grupo de la fila) — por eso NO hace falta llamar
 * `/unidades/:id/ponderacion-disponible` (1.5) aparte para pintar
 * "Disponible para asignar: X%".
 *
 * Confirmado por lectura directa de `fn_actividad_disponibles_listar`
 * (sso V223): no trae `es_evaluativa` (eso solo lo expone
 * `fn_unidad_actividades_listar`, un endpoint distinto) — `tipo` sale de
 * `tipo_actividad` tal cual.
 */
interface ActividadDisponibleRow {
  pk_tactividad: number
  titulo: string
  tipo_actividad?: string | null
  instrumento_evaluacion?: string | null
  grupo?: string | null
  porcentaje_disponible?: number | null
  fecha_inicio?: string | null
  no_cuenta_en_nota?: boolean | null
  es_refuerzo?: boolean | null
  puede_vincular?: boolean | null
  motivo_no_vincular?: string | null
}

export interface ActividadDisponible {
  id: number
  nombre: string
  tipo: string
  instrumento: string
  grupo: string
  porcentajeDisponible: number | null
  /** `yyyy-MM-dd`. */
  fechaInicio: string
  /** Reglas 98/99: no cuenta en la nota (badge «No cuenta en la nota»). */
  noCuentaEnNota: boolean
  esRefuerzo: boolean
  /** Bandera del backend: si es false, «Vincular» queda deshabilitado con `motivoNoVincular`. */
  puedeVincular: boolean
  motivoNoVincular: string | null
}

function toActividadDisponible(row: ActividadDisponibleRow): ActividadDisponible {
  return {
    id: row.pk_tactividad,
    nombre: row.titulo,
    tipo: row.tipo_actividad ?? "",
    instrumento: row.instrumento_evaluacion ?? "",
    grupo: row.grupo ?? "",
    porcentajeDisponible: row.porcentaje_disponible ?? null,
    fechaInicio: row.fecha_inicio ?? "",
    noCuentaEnNota: row.no_cuenta_en_nota ?? false,
    esRefuerzo: row.es_refuerzo ?? false,
    puedeVincular: row.puede_vincular ?? true,
    motivoNoVincular: row.motivo_no_vincular ?? null,
  }
}

async function fetchActividadesDisponibles(unidadId: number, search: string): Promise<ActividadDisponible[]> {
  const query = new URLSearchParams({ size: "50", pagina: "1" })
  if (search) query.set("search", search)
  const rows = await evalCol.getRows<ActividadDisponibleRow>(
    `/planeador/unidades/${unidadId}/actividades-disponibles?${query}`,
  )
  return rows.map(toActividadDisponible)
}

export function useUnidadActividadesDisponiblesQuery(unidadId: number | undefined, search: string) {
  return useQuery({
    queryKey:
      unidadId != null
        ? planeadorKeys.unidad.actividadesDisponibles(unidadId, search)
        : planeadorKeys.unidad.actividadesDisponibles("none", search),
    queryFn: () => fetchActividadesDisponibles(unidadId!, search),
    enabled: unidadId != null,
    placeholderData: (previous) => previous,
    staleTime: 1000 * 15,
  })
}
