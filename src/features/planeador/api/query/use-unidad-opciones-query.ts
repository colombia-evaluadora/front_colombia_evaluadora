import { useQuery } from "@tanstack/react-query"

import { evalCol } from "@/lib/eval-col-client"
import { planeadorKeys } from "@/features/planeador/api/query-keys"
import { proveedorMeta } from "@/lib/offline/query-meta"

/** Fila de `GET /planeador/unidades/opciones-crear` (`fn_unidad_opciones_crear`): la carga del docente. */
interface OpcionCrearRow {
  fk_tgrado: number
  grado: string
  fk_tasignatura: number
  asignatura: string
  fk_tsede: number
  sede: string
  fk_tlv_jornada: number | null
  jornada: string | null
  pk_referente_curricular: number | null
  rotulo_unidad: string | null
  es_evaluativo: boolean | null
  /** Máximo numérico de la escala del par Grado+Área; NULL si no aplica (formato no numérico). */
  formato_maximo: number | null
  /** Solo con formato Cualitativo. */
  valoraciones?: { nombre: string; porcentaje: number }[] | null
}

export interface UnidadOpcionCrear {
  gradoId: number
  grado: string
  asignaturaId: number
  asignatura: string
  sedeId: number
  sede: string
  jornadaId: number | null
  jornada: string | null
  referenteId: number | null
  rotuloUnidad: string | null
  esEvaluativo: boolean
  formatoMaximo: number | null
  valoraciones: { nombre: string; porcentaje: number }[]
}

/** Grado + área/asignatura que el docente puede elegir al crear (Fase 2 del front la usa en la ficha). */
export function useUnidadOpcionesCrearQuery(enabled = true) {
  return useQuery({
    meta: proveedorMeta(),
    queryKey: planeadorKeys.unidades.opcionesCrear(),
    queryFn: async (): Promise<UnidadOpcionCrear[]> => {
      const rows = await evalCol.getRows<OpcionCrearRow>("/planeador/unidades/opciones-crear")
      return rows.map((r) => ({
        gradoId: r.fk_tgrado,
        grado: r.grado,
        asignaturaId: r.fk_tasignatura,
        asignatura: r.asignatura,
        sedeId: r.fk_tsede,
        sede: r.sede,
        jornadaId: r.fk_tlv_jornada ?? null,
        jornada: r.jornada ?? null,
        referenteId: r.pk_referente_curricular ?? null,
        rotuloUnidad: r.rotulo_unidad ?? null,
        esEvaluativo: r.es_evaluativo ?? true,
        formatoMaximo: r.formato_maximo ?? null,
        valoraciones: (r.valoraciones ?? []).map((v) => ({ nombre: v.nombre, porcentaje: Number(v.porcentaje) })),
      }))
    },
    enabled,
    staleTime: 1000 * 60 * 5,
  })
}

interface OpcionCalculoRow {
  pk_lista_valor: number
  valor: string
  nombre: string
  modo: string | null
}

export interface UnidadOpcionCalculo {
  id: number
  valor: string
  nombre: string
  /** Modo de cálculo que usa el backend (ponderar / sumar / promediar). */
  modo: string
}

/** Formas de cálculo (`CALCULO_DEFINITIVA`) con su modo, desde el catálogo. */
export function useUnidadOpcionesCalculoQuery(enabled = true) {
  return useQuery({
    meta: proveedorMeta(),
    queryKey: planeadorKeys.unidades.opcionesCalculo(),
    queryFn: async (): Promise<UnidadOpcionCalculo[]> => {
      const rows = await evalCol.getRows<OpcionCalculoRow>("/planeador/unidades/opciones-calculo")
      // Las opciones sin modo no tienen método de cálculo: no se muestran.
      return rows
        .filter((r): r is OpcionCalculoRow & { modo: string } => Boolean(r.modo))
        .map((r) => ({ id: r.pk_lista_valor, valor: r.valor, nombre: r.nombre, modo: r.modo }))
    },
    enabled,
    staleTime: 1000 * 60 * 10,
  })
}

interface OpcionJornadaRow {
  fk_tlv_jornada: number
  jornada: string
}

export interface UnidadOpcionJornada {
  id: number
  nombre: string
}

/** Jornadas del alcance del usuario, acotadas a una sede si se pasa (`?SEDE=`). */
export function useUnidadOpcionesJornadasQuery(sedeId?: number, enabled = true) {
  return useQuery({
    meta: proveedorMeta(),
    queryKey: planeadorKeys.unidades.opcionesJornadas(sedeId),
    queryFn: async (): Promise<UnidadOpcionJornada[]> => {
      const query = new URLSearchParams()
      if (sedeId != null) query.set("SEDE", String(sedeId))
      const qs = query.toString()
      const rows = await evalCol.getRows<OpcionJornadaRow>(
        `/planeador/unidades/opciones-jornadas${qs ? `?${qs}` : ""}`,
      )
      return rows.map((r) => ({ id: r.fk_tlv_jornada, nombre: r.jornada }))
    },
    enabled,
    staleTime: 1000 * 60 * 5,
  })
}
