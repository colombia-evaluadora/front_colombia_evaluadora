import { aJsonb, jsonDe } from "@/features/configuracion-reportes/api/jsonb"
import {
  ORDEN_REPORTES,
  type CabeceraReporteValores,
  type ColumnaReporte,
  type ColumnaValores,
  type DatoOpcion,
  type Equivalencia,
  type EstadoReporte,
  type ReporteCreado,
  type ReporteDetalle,
  type ReporteResumen,
  type ReportesParams,
  type ResultadoActivacion,
} from "@/features/configuracion-reportes/api/types-reportes-externos"

type Num = number | string

/** Fila de `GET /configuracion-reportes/reportes-externos` (V830.24, `fn_reporte_externo_cfg_listar`). */
export interface ReporteRow {
  pk: Num
  codigo: string
  nombre: string
  sistema_destino: string
  fk_unidad: Num
  unidad: string
  version: string
  estado: EstadoReporte
  vigente_desde: string | null
  version_activa: string | null
  siguiente_version: string
  puede_modificar: boolean
  puede_activar: boolean
  puede_eliminar: boolean
  puede_nueva_version: boolean
  puede_inactivar: boolean
  total_count?: Num
}

export interface ColumnaRow {
  pk: Num
  orden: Num
  encabezado: string
  fk_dato: Num
  campo: string
  dato_nombre: string | null
  formato: string | null
  obligatorio: boolean
  sensible: boolean
  es_lista: boolean
  equivalencias_total: Num
  equivalencias_con_codigo: Num
  sin_equivalencia: Num
}

/** El detalle (y lo que devuelven las escrituras de columna) es un JSONB. */
export interface ReporteDetalleRow {
  pk: Num
  codigo: string
  nombre: string
  sistema_destino: string
  fk_unidad: Num
  unidad: string
  fk_formato: Num
  formato: string
  periodicidad: string | null
  vigente_desde: string | null
  version: string
  estado: EstadoReporte
  version_activa: string | null
  siguiente_version: string
  puede_modificar: boolean
  columnas: ColumnaRow[]
}

export interface DatoOpcionRow {
  pk: Num
  campo: string
  nombre: string
  es_lista: boolean
  sensible: boolean
}

export interface EquivalenciaRow {
  pk_valor: Num
  nombre: string
  codigo_oficial: string | null
  codigo_columna: string | null
  codigo_efectivo: string | null
  sin_equivalencia: boolean
}

/** La función devuelve su JSONB en una sola columna (`reporte`, `resultado`…): se toma por su nombre o, si ya viene plano, tal cual. */
export const desenvolver = <T extends object>(fila: object, clave: string): T => {
  const registro = fila as Record<string, unknown>
  return jsonDe((clave in registro ? registro[clave] : registro) as T | string)
}

/** El back manda la fecha como timestamp ISO; el formulario y el DatePicker usan `YYYY-MM-DD`. */
export const soloFecha = (valor: string | null | undefined): string | null => (valor ? valor.slice(0, 10) : null)

export const toReporteResumen = (row: ReporteRow): ReporteResumen => ({
  id: Number(row.pk),
  codigo: row.codigo,
  nombre: row.nombre,
  sistemaDestino: row.sistema_destino,
  unidadId: Number(row.fk_unidad),
  unidad: row.unidad,
  version: row.version,
  estado: row.estado,
  vigenteDesde: soloFecha(row.vigente_desde),
  versionActiva: row.version_activa || null,
  siguienteVersion: row.siguiente_version,
  puedeModificar: Boolean(row.puede_modificar),
  puedeActivar: Boolean(row.puede_activar),
  puedeEliminar: Boolean(row.puede_eliminar),
  puedeNuevaVersion: Boolean(row.puede_nueva_version),
  puedeInactivar: Boolean(row.puede_inactivar),
})

export const toColumnaReporte = (row: ColumnaRow): ColumnaReporte => ({
  id: Number(row.pk),
  orden: Number(row.orden),
  encabezado: row.encabezado,
  datoId: Number(row.fk_dato),
  campo: row.campo,
  datoNombre: row.dato_nombre || row.campo,
  formato: row.formato ?? "",
  obligatorio: Boolean(row.obligatorio),
  sensible: Boolean(row.sensible),
  esLista: Boolean(row.es_lista),
  equivalenciasTotal: Number(row.equivalencias_total),
  equivalenciasConCodigo: Number(row.equivalencias_con_codigo),
  sinEquivalencia: Number(row.sin_equivalencia),
})

export function toReporteDetalle(fila: object): ReporteDetalle {
  const row = desenvolver<ReporteDetalleRow>(fila, "reporte")
  return {
    id: Number(row.pk),
    codigo: row.codigo,
    nombre: row.nombre,
    sistemaDestino: row.sistema_destino,
    unidadId: Number(row.fk_unidad),
    unidad: row.unidad,
    formatoId: Number(row.fk_formato),
    formato: row.formato,
    periodicidad: row.periodicidad ?? "",
    vigenteDesde: soloFecha(row.vigente_desde),
    version: row.version,
    estado: row.estado,
    versionActiva: row.version_activa || null,
    siguienteVersion: row.siguiente_version,
    puedeModificar: Boolean(row.puede_modificar),
    columnas: (row.columnas ?? []).map(toColumnaReporte),
  }
}

export const toDatoOpcion = (row: DatoOpcionRow): DatoOpcion => ({
  id: Number(row.pk),
  campo: row.campo,
  nombre: row.nombre,
  esLista: Boolean(row.es_lista),
  sensible: Boolean(row.sensible),
})

export const toEquivalencia = (row: EquivalenciaRow): Equivalencia => ({
  valorId: Number(row.pk_valor),
  nombre: row.nombre,
  codigoOficial: row.codigo_oficial ?? "",
  codigoColumna: row.codigo_columna ?? "",
  codigoEfectivo: row.codigo_efectivo ?? "",
  sinEquivalencia: Boolean(row.sin_equivalencia),
})

export function toReporteCreado(fila: object): ReporteCreado {
  const row = desenvolver<{ pk: Num; codigo: string; version: string }>(fila, "reporte")
  return { id: Number(row.pk), codigo: row.codigo, version: row.version }
}

export function toResultadoActivacion(fila: object): ResultadoActivacion {
  type Par = { pk: Num; version: string }
  const row = desenvolver<{ activada: Par; inactivada: Par | null }>(fila, "resultado")
  return {
    activada: { id: Number(row.activada.pk), version: row.activada.version },
    inactivada: row.inactivada ? { id: Number(row.inactivada.pk), version: row.inactivada.version } : null,
  }
}

/** Query string del listado: PAGE desde 0; lo vacío no se manda. */
export function toReportesQuery(p: ReportesParams): string {
  const query = new URLSearchParams()
  if (p.buscar.trim()) query.set("Q", p.buscar.trim())
  if (p.estado) query.set("ESTADO", p.estado)
  if (p.unidad != null) query.set("UNIDAD", String(p.unidad))
  if (p.orden) {
    query.set("ORDEN", ORDEN_REPORTES[p.orden])
    query.set("DIRECCION", p.desc ? "desc" : "asc")
  }
  query.set("PAGE", String(p.page))
  query.set("SIZE", String(p.pageSize))
  return query.toString()
}

/** Cuerpo de crear y de guardar la cabecera; la vigencia vacía no se manda (se exige al activar). */
export function toCabeceraBody(v: CabeceraReporteValores) {
  return {
    NOMBRE: v.nombre.trim(),
    SISTEMA_DESTINO: v.sistemaDestino.trim(),
    UNIDAD: Number(v.unidad),
    FORMATO: Number(v.formato),
    PERIODICIDAD: v.periodicidad.trim(),
    ...(v.vigenteDesde ? { VIGENTE_DESDE: v.vigenteDesde } : {}),
  }
}

export const toColumnaBody = (v: ColumnaValores) => ({
  ORDEN: Number(v.orden),
  ENCABEZADO: v.encabezado.trim(),
  DATO: Number(v.dato),
  FORMATO: v.formato.trim(),
  OBLIGATORIO: v.obligatorio,
})

export const toEquivalenciasBody = (items: { valor: number; codigo: string }[]) => ({ EQUIVALENCIAS: aJsonb(items) })
