import { aJsonb } from "@/features/configuracion-reportes/api/jsonb"
import { desenvolver, soloFecha } from "@/features/configuracion-reportes/api/rows-reportes-externos"
import type {
  CalidadValores,
  DetalleCalidad,
  ResultadoNuevaVersionCalidad,
  VersionCalidad,
} from "@/features/configuracion-reportes/api/types-calidad"
import type { EstadoReporte } from "@/features/configuracion-reportes/api/types-reportes-externos"

type Num = number | string

/** Fila de `GET /configuracion-reportes/parametros-calidad` (`fn_calidad_parametro_listar`). */
export interface VersionCalidadRow {
  pk: Num
  version: string
  vigente_desde: string | null
  cortes: Num
  estado: EstadoReporte
  version_activa: string | null
  siguiente_version: string | null
  puede_modificar: boolean
  puede_activar: boolean
  puede_eliminar: boolean
  puede_nueva_version: boolean
}

interface DetalleCalidadRow {
  pk: Num
  version: string
  estado: EstadoReporte
  vigente_desde: string | null
  umbral: Num | null
  puede_modificar: boolean
  cortes: { nombre: string; mes: Num; dia: Num }[]
  edades: { grado: Num; grado_nombre: string; edad_minima: Num; edad_maxima: Num }[]
  ciclos: { grado: Num; grado_nombre: string; edad_minima: Num }[]
}

export const toVersionCalidad = (row: VersionCalidadRow): VersionCalidad => ({
  id: Number(row.pk),
  version: row.version,
  vigenteDesde: soloFecha(row.vigente_desde),
  cortes: Number(row.cortes),
  estado: row.estado,
  versionActiva: row.version_activa || null,
  siguienteVersion: row.siguiente_version || null,
  puedeModificar: Boolean(row.puede_modificar),
  puedeActivar: Boolean(row.puede_activar),
  puedeEliminar: Boolean(row.puede_eliminar),
  puedeNuevaVersion: Boolean(row.puede_nueva_version),
})

export function toDetalleCalidad(fila: object): DetalleCalidad {
  const row = desenvolver<DetalleCalidadRow>(fila, "parametro")
  return {
    id: Number(row.pk),
    version: row.version,
    estado: row.estado,
    vigenteDesde: soloFecha(row.vigente_desde),
    umbral: row.umbral == null ? 0 : Number(row.umbral),
    puedeModificar: Boolean(row.puede_modificar),
    cortes: (row.cortes ?? []).map((c) => ({ nombre: c.nombre, mes: Number(c.mes), dia: Number(c.dia) })),
    edades: (row.edades ?? []).map((e) => ({
      grado: Number(e.grado),
      gradoNombre: e.grado_nombre,
      edadMinima: Number(e.edad_minima),
      edadMaxima: Number(e.edad_maxima),
    })),
    ciclos: (row.ciclos ?? []).map((c) => ({ grado: Number(c.grado), gradoNombre: c.grado_nombre, edadMinima: Number(c.edad_minima) })),
  }
}

export function toNuevaVersionCalidad(fila: object): ResultadoNuevaVersionCalidad {
  const row = desenvolver<{ pk: Num; version: string }>(fila, "parametro")
  return { id: Number(row.pk), version: row.version }
}

/** Valores del formulario desde el detalle; un borrador nuevo sin umbral queda vacío. */
export const toCalidadValores = (d: DetalleCalidad): CalidadValores => ({
  vigenteDesde: d.vigenteDesde ?? "",
  umbral: d.umbral ? String(d.umbral) : "",
  cortes: d.cortes.map((c) => ({ nombre: c.nombre, mes: String(c.mes), dia: String(c.dia) })),
  edades: d.edades.map((e) => ({ grado: String(e.grado), edadMinima: String(e.edadMinima), edadMaxima: String(e.edadMaxima) })),
  ciclos: d.ciclos.map((c) => ({ grado: String(c.grado), edadMinima: String(c.edadMinima) })),
})

/** Los tres hijos viajan serializados: query-service deja vacío un arreglo anidado. */
export const toCalidadBody = (v: CalidadValores) => ({
  VIGENTE_DESDE: v.vigenteDesde,
  UMBRAL: Number(v.umbral),
  CORTES: aJsonb(v.cortes.map((c) => ({ nombre: c.nombre.trim(), mes: Number(c.mes), dia: Number(c.dia) }))),
  EDADES: aJsonb(v.edades.map((e) => ({ grado: Number(e.grado), edad_minima: Number(e.edadMinima), edad_maxima: Number(e.edadMaxima) }))),
  CICLOS: aJsonb(v.ciclos.map((c) => ({ grado: Number(c.grado), edad_minima: Number(c.edadMinima) }))),
})
