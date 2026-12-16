import {
  CARGOS_CON_FUNCIONARIO,
  PESTANAS_DOCUMENTO,
  type BorradorDocumento,
  type CargoFirmante,
  type DocumentoDetalle,
  type DocumentoRef,
  type DocumentoResumen,
  type DocumentosParams,
  type Encargado,
  type EstablecimientoOpcion,
  type EstadoDocumento,
  type Firmante,
  type FirmasDocumento,
  type FuncionarioOpcion,
  type FuncionariosOpcionesParams,
  type PestanaBasica,
  type PestanaDocumento,
  type TextoDocumento,
  type VistaPreviaRef,
} from "@/features/configuracion-reportes/api/types"

/** Fila de `GET /configuracion-reportes/documentos` (V830.6, `fn_reporte_documento_listar`). */
export interface DocumentoRow {
  pk: number | string
  codigo: string
  nombre: string
  modulo: string
  estado: EstadoDocumento
  ultima_modificacion: string | null
  puede_configurar: boolean
  puede_restablecer: boolean
  restablecible: boolean
  total_count?: number | string
}

/** Fila de `GET /configuracion-reportes/establecimientos-opciones`. */
export interface EstablecimientoOpcionRow {
  id: number | string
  nombre: string
}

export const toDocumentoResumen = (row: DocumentoRow): DocumentoResumen => ({
  id: Number(row.pk),
  codigo: row.codigo,
  nombre: row.nombre,
  modulo: row.modulo,
  estado: row.estado,
  ultimaModificacion: row.ultima_modificacion || null,
  puedeConfigurar: Boolean(row.puede_configurar),
  puedeRestablecer: Boolean(row.puede_restablecer),
  restablecible: Boolean(row.restablecible),
})

export const toEstablecimientoOpcion = (row: EstablecimientoOpcionRow): EstablecimientoOpcion => ({
  id: Number(row.id),
  nombre: row.nombre,
})

/** Query string del listado: PAGE desde 0; lo vacío no se manda (el back lo toma como sin filtro). */
export function toDocumentosQuery(p: DocumentosParams): string {
  const query = new URLSearchParams()
  if (p.buscar.trim()) query.set("Q", p.buscar.trim())
  if (p.modulo) query.set("MODULO", p.modulo)
  if (p.estado) query.set("ESTADO", p.estado)
  if (p.establecimiento != null) query.set("ESTABLECIMIENTO", String(p.establecimiento))
  query.set("PAGE", String(p.page))
  query.set("SIZE", String(p.pageSize))
  return query.toString()
}

/** Body de la vista previa (`POST /reportes/documento-vista-previa`): los filtros viajan bajo `filters`; `TEXTO` solo si hay texto sin guardar. */
export const toVistaPreviaFilters = ({ id, establecimiento, texto }: VistaPreviaRef) => ({
  ID: id,
  ...(establecimiento != null ? { ESTABLECIMIENTO: establecimiento } : {}),
  ...(texto != null ? { TEXTO: texto } : {}),
})

/** Body de `POST /configuracion-reportes/documentos/:ID/restablecer`. */
export const toRestablecerBody = ({ establecimiento }: DocumentoRef) => (establecimiento != null ? { ESTABLECIMIENTO: establecimiento } : {})

/** Una pestaña que el documento no tiene llega solo como `{ admite: false }`. */
interface PestanaBasicaRow {
  admite: boolean
  ajustable?: boolean
}

interface TextoRow extends PestanaBasicaRow {
  texto?: string
  texto_base?: string
  texto_provisional?: boolean
  campos?: { etiqueta: string; obligatorio: boolean }[]
}

interface FirmanteRow {
  orden: number
  cargo: string | null
  cargo_nombre: string | null
  origen: string | null
  protegido: boolean
  fk_funcionario: number | string | null
  funcionario: string | null
  cargo_mostrado: string | null
  sin_funcionario: boolean
}

interface EncargadoRow {
  cargo: string
  cargo_nombre: string
  fk_funcionario: number | string
  funcionario: string
  cargo_mostrado: string
  desde: string
  hasta: string
}

interface FirmasRow extends PestanaBasicaRow {
  solo_lectura?: boolean
  maximo?: number
  firmantes?: FirmanteRow[]
  encargados?: EncargadoRow[]
}

/** Fila de `GET /configuracion-reportes/documentos/:ID` y de la respuesta de `PUT` (V830.5, `fn_reporte_documento_detalle_interno`). */
export interface DocumentoDetalleRow {
  pk: number | string
  codigo: string
  nombre: string
  modulo: string
  estado: EstadoDocumento
  ultima_modificacion: string | null
  solo_lectura: boolean
  restablecible: boolean
  puede_restablecer: boolean
  fk_testablecimiento: number | string
  establecimiento: string
  pestanas: PestanaDocumento[] | string
  texto: TextoRow | string
  firmas: FirmasRow | string
  presentacion: PestanaBasicaRow | string
  numeracion: PestanaBasicaRow | string
  opciones: PestanaBasicaRow | string
}

/** Fila de `GET /configuracion-reportes/documentos/:ID/funcionarios-opciones`. */
export interface FuncionarioOpcionRow {
  fk_tfuncionario: number | string
  nombre: string
  documento: string | null
  protegido: boolean
}

/** Los JSONB pueden llegar ya objeto o como texto, según el cliente del gateway. */
const jsonDe = <T>(valor: T | string): T => (typeof valor === "string" ? (JSON.parse(valor) as T) : valor)

const fechaIso = (valor: string) => valor.slice(0, 10)

const toTexto = (row: TextoRow): TextoDocumento => ({
  admite: Boolean(row.admite),
  ajustable: Boolean(row.ajustable),
  texto: row.texto ?? "",
  textoBase: row.texto_base ?? "",
  textoProvisional: Boolean(row.texto_provisional),
  campos: (row.campos ?? []).map((c) => ({
    etiqueta: c.etiqueta,
    obligatorio: Boolean(c.obligatorio),
  })),
})

const toFirmante = (row: FirmanteRow): Firmante => ({
  orden: Number(row.orden),
  cargo: (row.cargo as CargoFirmante | null) || null,
  cargoNombre: row.cargo_nombre,
  origen: row.origen,
  protegido: Boolean(row.protegido),
  fkFuncionario: row.fk_funcionario != null ? Number(row.fk_funcionario) : null,
  funcionario: row.funcionario,
  cargoMostrado: row.cargo_mostrado ?? row.cargo_nombre ?? "",
  sinFuncionario: Boolean(row.sin_funcionario),
})

const toEncargado = (row: EncargadoRow): Encargado => ({
  cargo: row.cargo as CargoFirmante,
  cargoNombre: row.cargo_nombre,
  fkFuncionario: Number(row.fk_funcionario),
  funcionario: row.funcionario,
  cargoMostrado: row.cargo_mostrado,
  desde: fechaIso(row.desde),
  hasta: fechaIso(row.hasta),
})

const toFirmas = (row: FirmasRow): FirmasDocumento => ({
  admite: Boolean(row.admite),
  ajustable: Boolean(row.ajustable),
  soloLectura: Boolean(row.solo_lectura),
  maximo: row.maximo ?? 3,
  firmantes: (row.firmantes ?? []).map(toFirmante),
  encargados: (row.encargados ?? []).map(toEncargado),
})

const toPestanaBasica = (row: PestanaBasicaRow): PestanaBasica => ({
  admite: Boolean(row.admite),
  ajustable: Boolean(row.ajustable),
})

export function toDocumentoDetalle(row: DocumentoDetalleRow): DocumentoDetalle {
  const pestanas = jsonDe(row.pestanas)
  return {
    id: Number(row.pk),
    codigo: row.codigo,
    nombre: row.nombre,
    modulo: row.modulo,
    estado: row.estado,
    ultimaModificacion: row.ultima_modificacion || null,
    soloLectura: Boolean(row.solo_lectura),
    restablecible: Boolean(row.restablecible),
    puedeRestablecer: Boolean(row.puede_restablecer),
    establecimientoId: Number(row.fk_testablecimiento),
    establecimiento: row.establecimiento,
    pestanas: pestanas.filter((p): p is PestanaDocumento => (PESTANAS_DOCUMENTO as readonly string[]).includes(p)),
    texto: toTexto(jsonDe(row.texto)),
    firmas: toFirmas(jsonDe(row.firmas)),
    presentacion: toPestanaBasica(jsonDe(row.presentacion)),
    numeracion: toPestanaBasica(jsonDe(row.numeracion)),
    opciones: toPestanaBasica(jsonDe(row.opciones)),
  }
}

export const toFuncionarioOpcion = (row: FuncionarioOpcionRow): FuncionarioOpcion => ({
  id: Number(row.fk_tfuncionario),
  nombre: row.nombre,
  documento: row.documento ?? "",
  protegido: Boolean(row.protegido),
})

/** Query string de funcionarios-opciones: lo vacío no se manda; `LIMIT` acota la lista del buscador. */
export function toFuncionariosOpcionesQuery({ establecimiento, cargo, buscar }: FuncionariosOpcionesParams, limite = 50): string {
  const query = new URLSearchParams()
  if (cargo) query.set("CARGO", cargo)
  if (buscar.trim()) query.set("Q", buscar.trim())
  if (establecimiento != null) query.set("ESTABLECIMIENTO", String(establecimiento))
  query.set("LIMIT", String(limite))
  return query.toString()
}

export const toFirmanteBody = (f: Firmante) => ({
  ...(f.cargo ? { CARGO: f.cargo } : { ORIGEN: f.origen }),
  ...(f.cargo && (CARGOS_CON_FUNCIONARIO as readonly string[]).includes(f.cargo) ? { FK_FUNCIONARIO: f.fkFuncionario } : {}),
  CARGO_MOSTRADO: f.cargoMostrado.trim(),
  ORDEN: f.orden,
})

export const toEncargadoBody = (e: Encargado) => ({
  CARGO: e.cargo,
  FK_FUNCIONARIO: e.fkFuncionario,
  CARGO_MOSTRADO: e.cargoMostrado.trim(),
  DESDE: e.desde,
  HASTA: e.hasta,
})

/** Secciones del borrador que cambiaron: solo ellas viajan en el `PUT`. */
export type SeccionesModificadas = { texto: boolean; firmas: boolean; encargados: boolean }

/** Body de `PUT /configuracion-reportes/documentos/:ID`: lo que no se manda no se toca; las listas reemplazan a las guardadas. */
export function toGuardarBody({ establecimiento }: DocumentoRef, borrador: BorradorDocumento, cambios: SeccionesModificadas) {
  return {
    ...(establecimiento != null ? { ESTABLECIMIENTO: establecimiento } : {}),
    ...(cambios.texto ? { TEXTO: borrador.texto } : {}),
    ...(cambios.firmas ? { FIRMAS: borrador.firmas.map(toFirmanteBody) } : {}),
    ...(cambios.encargados ? { ENCARGADOS: borrador.encargados.map(toEncargadoBody) } : {}),
  }
}
