import type { SelectOption } from "@/lib/catalog-options"

import { aJsonb, jsonDe } from "@/features/configuracion-reportes/api/jsonb"
import { numeroONulo, toFirmanteBody, toOpcionBody } from "@/features/configuracion-reportes/api/rows"
import {
  PESTANAS_DOCUMENTO,
  type CargoFirmante,
  type EnfoqueOpcion,
  type Firmante,
  type PestanaDocumento,
} from "@/features/configuracion-reportes/api/types"
import {
  ORDEN_PLANTILLAS,
  PAPEL_TARJETA,
  type AvisoCorreo,
  type AvisosParams,
  type BorradorGeneral,
  type BorradorPlantilla,
  type DocumentoCreado,
  type EstadoModelo,
  type EstadoPlantilla,
  type GeneralPlantilla,
  type GenerarDocumentoVars,
  type ModeloPlantilla,
  type ModelosParams,
  type OpcionesPlantillas,
  type OrigenPlantilla,
  type PlantillaDetalle,
  type PlantillaResumen,
  type PlantillasParams,
  type Salida,
} from "@/features/configuracion-reportes/api/types-plantillas"

/** Fila de `GET /configuracion-reportes/plantillas-base` (V830.16, `fn_plantilla_base_listar`). */
export interface PlantillaRow {
  pk: number | string
  codigo: string
  nombre: string
  modulo: string
  origen: OrigenPlantilla
  estado: EstadoPlantilla
  niveles: string[] | string | null
  firmas_fijas: boolean
  ajustado_en: number | string
  ultima_modificacion: string | null
  puede_activar: boolean
  puede_eliminar: boolean
  total_count?: number | string
}

interface GeneralRow {
  salidas: Salida[]
  admite_excel: boolean
  tamanio_papel: string | null
  orientacion: string | null
  margen_mm: number | string | null
  encabezado: boolean
  encabezado_editable: boolean
  pie: boolean
  firmas: boolean
  firmas_fijas: boolean
  codigo_qr: boolean
  admite_qr: boolean
  fuente: string | null
  fuente_nombre?: string | null
  fuente_editable: boolean
  vista?: string | null
  dirigida_a: boolean | null
  estados: string[]
  roles: { id: number | string; nombre: string }[]
}

interface FirmanteBaseRow {
  orden: number | string
  cargo: string | null
  cargo_nombre: string | null
  origen: string
  origen_nombre: string
  cargo_mostrado: string | null
}

/** Una pestaña que el documento no admite llega solo como `{ admite: false }`. */
interface TextoBaseRow {
  admite: boolean
  texto?: string | null
  texto_provisional?: boolean
  campos?: { etiqueta: string; obligatorio: boolean }[]
}

interface FirmasBaseRow {
  admite: boolean
  fijas?: boolean
  maximo?: number
  firmantes?: FirmanteBaseRow[]
}

interface PresentacionBaseRow {
  admite: boolean
  marca_agua?: number | string | null
  marca_agua_nombre?: string | null
  requiere_modelo?: boolean
  admite_margenes?: boolean
  margen_mm?: number | string | null
  modelo_predeterminado?: string | null
}

interface OpcionesBaseRow {
  admite: boolean
  opciones?: { codigo: string; etiqueta: string; enfoque: string | null; valor: boolean }[]
}

interface NivelRow {
  codigo: string
  nombre: string
  admite: boolean
  encendido: boolean
  ayuda: string | null
  ajustado_en: number | string
}

/** Fila de `GET`, `POST` y `PUT` de `/configuracion-reportes/plantillas-base[/:ID]` (V830.15, `fn_plantilla_base_detalle_interno`). */
export interface PlantillaDetalleRow {
  pk: number | string
  codigo: string
  nombre: string
  modulo: string
  origen: OrigenPlantilla
  estado: EstadoPlantilla
  ultima_modificacion: string | null
  aplica_a: number | string
  conservan: number | string
  puede_eliminar: boolean
  general: GeneralRow | string
  texto: TextoBaseRow | string
  firmas: FirmasBaseRow | string
  presentacion: PresentacionBaseRow | string
  numeracion: unknown
  opciones: OpcionesBaseRow | string
  niveles: NivelRow[] | string
}

type ValorLista = { valor: string; nombre: string }

/** Fila única de `GET /configuracion-reportes/plantillas-base/opciones`. */
export interface OpcionesPlantillasRow {
  modulos: string[] | string | null
  tamanios_papel: ValorLista[] | string | null
  orientaciones: ValorLista[] | string | null
  cargos: ValorLista[] | string | null
  origenes_firmante: ValorLista[] | string | null
  fuentes: FuenteRow[] | string | null
  documentos_modelo: { id: number | string; nombre: string }[] | string | null
}

interface FuenteRow extends ValorLista {
  campos: { etiqueta: string; principal: boolean }[] | null
  estados: ValorLista[] | null
  roles: { id: number | string; nombre: string }[] | null
}

/** Fila de `GET /configuracion-reportes/avisos-correo[/:ID]`. */
export interface AvisoRow {
  pk: number | string
  codigo: string
  nombre: string
  destinatario: string
  canal: string
  asunto: string
  texto: string
  campos: string[] | string | null
  modificado: boolean
  ultima_modificacion: string | null
  total_count?: number | string
}

/** Fila de `/configuracion-reportes/modelos-graficos`. */
export interface ModeloRow {
  pk: number | string
  fk_documento: number | string
  documento: string
  nombre: string
  predeterminado: boolean
  en_uso: number | string
  estado: EstadoModelo
  fk_archivo: number | string | null
  archivo_nombre: string | null
  puede_inactivar: boolean
  puede_eliminar: boolean
  total_count?: number | string
}

/** Fila de `GET /configuracion-reportes/documentos-creados`. */
export interface DocumentoCreadoRow {
  pk: number | string
  nombre: string
  accion: string
  dirigida_a: boolean
  estados: string[] | string | null
}

const lista = <T>(valor: T[] | string | null | undefined): T[] => (valor == null ? [] : (jsonDe<T[]>(valor) ?? []))
const toOpcion = (v: ValorLista): SelectOption<string> => ({ value: v.valor, label: v.nombre })
const toIdNombre = (r: { id: number | string; nombre: string }) => ({ id: Number(r.id), nombre: r.nombre })

export const toPlantillaResumen = (row: PlantillaRow): PlantillaResumen => ({
  id: Number(row.pk),
  codigo: row.codigo,
  nombre: row.nombre,
  modulo: row.modulo,
  origen: row.origen,
  estado: row.estado,
  niveles: lista(row.niveles),
  firmasFijas: Boolean(row.firmas_fijas),
  ajustadoEn: Number(row.ajustado_en),
  ultimaModificacion: row.ultima_modificacion || null,
  puedeActivar: Boolean(row.puede_activar),
  puedeEliminar: Boolean(row.puede_eliminar),
})

const toGeneral = (row: GeneralRow): GeneralPlantilla => ({
  salidas: row.salidas ?? [],
  admiteExcel: Boolean(row.admite_excel),
  tamanioPapel: row.tamanio_papel ?? "",
  orientacion: row.orientacion ?? "",
  margenMm: numeroONulo(row.margen_mm),
  encabezado: Boolean(row.encabezado),
  encabezadoEditable: Boolean(row.encabezado_editable),
  pie: Boolean(row.pie),
  firmas: Boolean(row.firmas),
  firmasFijas: Boolean(row.firmas_fijas),
  codigoQr: Boolean(row.codigo_qr),
  admiteQr: Boolean(row.admite_qr),
  fuente: row.fuente ?? "",
  fuenteEditable: Boolean(row.fuente_editable),
  dirigidaA: Boolean(row.dirigida_a),
  estados: row.estados ?? [],
  roles: (row.roles ?? []).map(toIdNombre),
})

/** Los firmantes de la base no llevan funcionario: cada establecimiento pone el suyo (Regla 3). */
const toFirmanteBase = (row: FirmanteBaseRow): Firmante => ({
  orden: Number(row.orden),
  cargo: (row.cargo as CargoFirmante | null) || null,
  cargoNombre: row.cargo_nombre,
  origen: row.origen,
  protegido: false,
  fkFuncionario: null,
  funcionario: null,
  cargoMostrado: row.cargo_mostrado ?? row.cargo_nombre ?? "",
  sinFuncionario: false,
})

export function toPlantillaDetalle(row: PlantillaDetalleRow): PlantillaDetalle {
  const texto = jsonDe(row.texto)
  const firmas = jsonDe(row.firmas)
  const presentacion = jsonDe(row.presentacion)
  const opciones = jsonDe(row.opciones)
  return {
    id: Number(row.pk),
    nombre: row.nombre,
    modulo: row.modulo,
    origen: row.origen,
    estado: row.estado,
    ultimaModificacion: row.ultima_modificacion || null,
    aplicaA: Number(row.aplica_a),
    conservan: Number(row.conservan),
    general: toGeneral(jsonDe(row.general)),
    texto: {
      admite: Boolean(texto.admite),
      texto: texto.texto ?? "",
      provisional: Boolean(texto.texto_provisional),
      campos: (texto.campos ?? []).map((c) => ({ etiqueta: c.etiqueta, obligatorio: Boolean(c.obligatorio) })),
    },
    firmas: { maximo: firmas.maximo ?? 3, firmantes: (firmas.firmantes ?? []).map(toFirmanteBase) },
    presentacion: {
      admite: Boolean(presentacion.admite),
      marcaAgua: numeroONulo(presentacion.marca_agua),
      marcaAguaNombre: presentacion.marca_agua_nombre ?? null,
      modeloPredeterminado: presentacion.requiere_modelo ? (presentacion.modelo_predeterminado ?? null) : null,
    },
    opciones: {
      admite: Boolean(opciones.admite),
      opciones: (opciones.opciones ?? []).map((o) => ({
        codigo: o.codigo,
        etiqueta: o.etiqueta,
        enfoque: (o.enfoque as EnfoqueOpcion | null) || null,
        valorBase: Boolean(o.valor),
        valor: Boolean(o.valor),
      })),
    },
    niveles: lista(row.niveles)
      .filter((n) => (PESTANAS_DOCUMENTO as readonly string[]).includes(n.codigo))
      .map((n) => ({
        codigo: n.codigo as PestanaDocumento,
        nombre: n.nombre,
        admite: Boolean(n.admite),
        encendido: Boolean(n.encendido),
        ayuda: n.ayuda || null,
        ajustadoEn: Number(n.ajustado_en),
      })),
  }
}

export const toOpcionesPlantillas = (row: OpcionesPlantillasRow): OpcionesPlantillas => ({
  modulos: lista(row.modulos),
  tamaniosPapel: lista(row.tamanios_papel).map(toOpcion),
  orientaciones: lista(row.orientaciones).map(toOpcion),
  cargos: lista(row.cargos).map(toOpcion),
  origenesFirmante: lista(row.origenes_firmante).map(toOpcion),
  fuentes: lista(row.fuentes).map((f) => ({
    valor: f.valor,
    nombre: f.nombre,
    campos: (f.campos ?? []).map((c) => ({ etiqueta: c.etiqueta, principal: Boolean(c.principal) })),
    estados: (f.estados ?? []).map(toOpcion),
    roles: (f.roles ?? []).map(toIdNombre),
  })),
  documentosModelo: lista(row.documentos_modelo).map(toIdNombre),
})

export const toAviso = (row: AvisoRow): AvisoCorreo => ({
  id: Number(row.pk),
  codigo: row.codigo,
  nombre: row.nombre,
  destinatario: row.destinatario,
  canal: row.canal,
  asunto: row.asunto,
  texto: row.texto,
  campos: lista(row.campos),
  modificado: Boolean(row.modificado),
  ultimaModificacion: row.ultima_modificacion || null,
})

export const toModelo = (row: ModeloRow): ModeloPlantilla => ({
  id: Number(row.pk),
  documentoId: Number(row.fk_documento),
  documento: row.documento,
  nombre: row.nombre,
  predeterminado: Boolean(row.predeterminado),
  enUso: Number(row.en_uso),
  estado: row.estado,
  archivoId: numeroONulo(row.fk_archivo),
  archivoNombre: row.archivo_nombre,
  puedeInactivar: Boolean(row.puede_inactivar),
  puedeEliminar: Boolean(row.puede_eliminar),
})

export const toDocumentoCreado = (row: DocumentoCreadoRow): DocumentoCreado => ({
  id: Number(row.pk),
  nombre: row.nombre,
  accion: row.accion,
  dirigidaA: Boolean(row.dirigida_a),
  estados: lista(row.estados),
})

/** Query string sin lo vacío: el back lo toma como «sin filtro». */
function aQuery(valores: Record<string, string | number | boolean | null | undefined>): string {
  const query = new URLSearchParams()
  for (const [clave, valor] of Object.entries(valores)) {
    if (valor != null && valor !== "") query.set(clave, String(valor))
  }
  return query.toString()
}

export const toPlantillasQuery = (p: PlantillasParams) =>
  aQuery({
    Q: p.buscar.trim(),
    MODULO: p.modulo,
    ORIGEN: p.origen,
    ESTADO: p.estado,
    ORDEN: p.orden ? ORDEN_PLANTILLAS[p.orden] : "",
    DESC: p.orden ? p.desc : null,
    PAGE: p.page,
    SIZE: p.pageSize,
  })

export const toAvisosQuery = (p: AvisosParams) => aQuery({ Q: p.buscar.trim(), DESTINATARIO: p.destinatario })

const siNo = (valor: "S" | "N" | "") => (valor ? valor === "S" : null)

export const toModelosQuery = (p: ModelosParams) =>
  aQuery({
    Q: p.buscar.trim(),
    ESTADO: p.estado,
    PREDETERMINADO: siNo(p.predeterminado),
    EN_USO: siNo(p.enUso),
    PAGE: p.page,
    SIZE: p.pageSize,
  })

const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** Clave de `GENERAL` de cada campo del formulario y el valor que viaja. */
const CLAVES_GENERAL: { campo: keyof BorradorGeneral; clave: string; soloCreado?: boolean; valor?: (g: BorradorGeneral) => unknown }[] = [
  { campo: "nombre", clave: "NOMBRE", soloCreado: true, valor: (g) => g.nombre.trim() },
  { campo: "fuente", clave: "FUENTE", soloCreado: true },
  { campo: "estados", clave: "ESTADOS", soloCreado: true },
  { campo: "roles", clave: "ROLES", soloCreado: true },
  { campo: "dirigidaA", clave: "DIRIGIDA_A", soloCreado: true },
  { campo: "codigoQr", clave: "CODIGO_QR" },
  { campo: "estado", clave: "ESTADO" },
  { campo: "salidas", clave: "SALIDAS" },
  { campo: "tamanioPapel", clave: "TAMANIO_PAPEL" },
  { campo: "orientacion", clave: "ORIENTACION" },
  { campo: "margenMm", clave: "MARGEN_MM", valor: (g) => Number(g.margenMm) },
  { campo: "encabezado", clave: "ENCABEZADO" },
  { campo: "pie", clave: "PIE" },
  { campo: "firmas", clave: "FIRMAS" },
]

/**
 * `GENERAL` con lo que cambió (todo en un documento nuevo): la clave que no llega conserva su valor. Al cambiar la fuente
 * viajan también los estados y los roles, que el back vuelve a exigir. Una tarjeta no manda orientación ni márgenes.
 */
export function toGeneralBody(general: BorradorGeneral, inicial: BorradorGeneral | null, creado: boolean): Record<string, unknown> {
  const cambiaFuente = creado && inicial != null && inicial.fuente !== general.fuente
  const tarjeta = general.tamanioPapel === PAPEL_TARJETA
  return Object.fromEntries(
    CLAVES_GENERAL.filter(({ campo, soloCreado }) => {
      if (soloCreado && !creado) return false
      if (tarjeta && (campo === "orientacion" || campo === "margenMm")) return false
      if (cambiaFuente && (campo === "estados" || campo === "roles")) return true
      return inicial == null || !igual(inicial[campo], general[campo])
    }).map(({ campo, clave, valor }) => [clave, valor ? valor(general) : general[campo]]),
  )
}

/**
 * Body de `POST` y `PUT /configuracion-reportes/plantillas-base`: solo lo que cambió frente a `inicial`. Todo menos `TEXTO` y
 * `CONFIRMAR` es JSONB y viaja serializado. `CONFIRMAR` acepta descartar los ajustes de un nivel que se apaga.
 */
export function toPlantillaBody(
  { nuevo, creado, confirmar }: { nuevo: boolean; creado: boolean; confirmar: boolean },
  inicial: BorradorPlantilla,
  actual: BorradorPlantilla,
): Record<string, unknown> {
  const general = toGeneralBody(actual.general, nuevo ? null : inicial.general, creado)
  const niveles = Object.fromEntries(PESTANAS_DOCUMENTO.filter((n) => inicial.niveles[n] !== actual.niveles[n]).map((n) => [n, actual.niveles[n]]))
  return {
    ...(Object.keys(general).length > 0 ? { GENERAL: aJsonb(general) } : {}),
    ...(inicial.texto !== actual.texto ? { TEXTO: actual.texto } : {}),
    ...(!igual(inicial.obligatorios, actual.obligatorios) ? { OBLIGATORIOS: aJsonb(actual.obligatorios) } : {}),
    ...(actual.general.firmas && !igual(inicial.firmas, actual.firmas) ? { FIRMAS: aJsonb(actual.firmas.map(toFirmanteBaseBody)) } : {}),
    ...(inicial.marcaAgua.id !== actual.marcaAgua.id ? { PRESENTACION: aJsonb({ MARCA_AGUA: actual.marcaAgua.id }) } : {}),
    ...(!igual(inicial.opciones, actual.opciones) ? { OPCIONES: aJsonb(actual.opciones.map(toOpcionBody)) } : {}),
    ...(Object.keys(niveles).length > 0 ? { NIVELES: aJsonb(niveles) } : {}),
    ...(confirmar ? { CONFIRMAR: true } : {}),
  }
}

const toFirmanteBaseBody = (f: Firmante) => {
  const { FK_FUNCIONARIO: _sinFuncionario, ...cuerpo } = toFirmanteBody(f) as ReturnType<typeof toFirmanteBody> & { FK_FUNCIONARIO?: unknown }
  return cuerpo
}

/** Filtros de `POST /reportes/documento-creado`: en `/reportes/*` los filtros sí son un objeto. */
export const toGenerarFilters = ({ documentoId, registro, dirigidaA, establecimiento }: GenerarDocumentoVars) => ({
  ID: documentoId,
  [registro.fuente]: registro.id,
  ...(dirigidaA != null ? { DIRIGIDA_A: dirigidaA.trim() } : {}),
  ...(establecimiento != null ? { ESTABLECIMIENTO: establecimiento } : {}),
})
