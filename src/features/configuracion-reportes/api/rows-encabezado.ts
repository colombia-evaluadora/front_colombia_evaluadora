import {
  TIPOS_ENCABEZADO,
  type BorradorEncabezado,
  type DatosEstablecimientoEncabezado,
  type EncabezadoPie,
  type EncabezadoRef,
  type TipoEncabezado,
} from "@/features/configuracion-reportes/api/types"

interface DatosEstablecimientoRow {
  nombre: string
  sede?: string | null
  codigo_dane?: string | null
  nit?: string | null
  resolucion?: string | null
  municipio?: string | null
  direccion?: string | null
  telefono?: string | null
  correo?: string | null
  pagina_web?: string | null
  fk_escudo?: number | string | null
}

/** Fila de `GET` y `PUT /configuracion-reportes/encabezado-pie` (V830.5, `fn_reporte_encabezado_obtener_interno`). */
export interface EncabezadoPieRow {
  fk_testablecimiento: number | string
  tipo: string
  tipo_nombre?: string
  enc_codigo_dane: boolean
  enc_nit: boolean
  enc_resolucion: boolean
  enc_sede: boolean
  enc_municipio: boolean
  lema: string | null
  pie_direccion: boolean
  pie_telefono: boolean
  pie_correo: boolean
  pie_pagina_web: boolean
  texto_pie: string | null
  fk_membrete: number | string | null
  membrete_nombre: string | null
  ajustado: boolean
  solo_lectura: boolean
  ultima_modificacion: string | null
  establecimiento: DatosEstablecimientoRow | string
}

const numeroONulo = (valor: number | string | null | undefined) => (valor != null && valor !== "" ? Number(valor) : null)

const toDatosEstablecimiento = (row: DatosEstablecimientoRow): DatosEstablecimientoEncabezado => ({
  nombre: row.nombre,
  sede: row.sede ?? null,
  codigoDane: row.codigo_dane ?? null,
  nit: row.nit ?? null,
  resolucion: row.resolucion ?? null,
  municipio: row.municipio ?? null,
  direccion: row.direccion ?? null,
  telefono: row.telefono ?? null,
  correo: row.correo ?? null,
  paginaWeb: row.pagina_web ?? null,
  fkEscudo: numeroONulo(row.fk_escudo),
})

export const toEncabezadoPie = (row: EncabezadoPieRow): EncabezadoPie => ({
  establecimientoId: Number(row.fk_testablecimiento),
  tipo: (TIPOS_ENCABEZADO as readonly string[]).includes(row.tipo) ? (row.tipo as TipoEncabezado) : "ESTANDAR",
  encCodigoDane: Boolean(row.enc_codigo_dane),
  encNit: Boolean(row.enc_nit),
  encResolucion: Boolean(row.enc_resolucion),
  encSede: Boolean(row.enc_sede),
  encMunicipio: Boolean(row.enc_municipio),
  lema: row.lema ?? "",
  pieDireccion: Boolean(row.pie_direccion),
  pieTelefono: Boolean(row.pie_telefono),
  pieCorreo: Boolean(row.pie_correo),
  piePaginaWeb: Boolean(row.pie_pagina_web),
  textoPie: row.texto_pie ?? "",
  fkMembrete: numeroONulo(row.fk_membrete),
  membreteNombre: row.membrete_nombre ?? null,
  ajustado: Boolean(row.ajustado),
  soloLectura: Boolean(row.solo_lectura),
  ultimaModificacion: row.ultima_modificacion || null,
  // El JSONB puede llegar ya objeto o como texto, según el cliente del gateway.
  establecimiento: toDatosEstablecimiento(typeof row.establecimiento === "string" ? (JSON.parse(row.establecimiento) as DatosEstablecimientoRow) : row.establecimiento),
})

/** Query string del GET: solo el Superadministrador manda el establecimiento. */
export const toEncabezadoQuery = ({ establecimiento }: EncabezadoRef) => (establecimiento != null ? `?ESTABLECIMIENTO=${establecimiento}` : "")

/** Body de `PUT /configuracion-reportes/encabezado-pie`: siempre todo el formulario; el lema y el texto vacíos viajan como NULL. */
export const toEncabezadoBody = ({ establecimiento }: EncabezadoRef, b: BorradorEncabezado) => ({
  ...(establecimiento != null ? { ESTABLECIMIENTO: establecimiento } : {}),
  TIPO: b.tipo,
  ENC_CODIGO_DANE: b.encCodigoDane,
  ENC_NIT: b.encNit,
  ENC_RESOLUCION: b.encResolucion,
  ENC_SEDE: b.encSede,
  ENC_MUNICIPIO: b.encMunicipio,
  LEMA: b.lema.trim() || null,
  PIE_DIRECCION: b.pieDireccion,
  PIE_TELEFONO: b.pieTelefono,
  PIE_CORREO: b.pieCorreo,
  PIE_PAGINA_WEB: b.piePaginaWeb,
  TEXTO_PIE: b.textoPie.trim() || null,
  FK_MEMBRETE: b.fkMembrete,
})
