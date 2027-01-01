import { aJsonb, jsonDe } from "@/features/configuracion-reportes/api/jsonb"
import {
  CARGOS_CON_FUNCIONARIO,
  PESTANAS_DOCUMENTO,
  type BorradorDocumento,
  type BorradorOpcion,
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
  type ModeloGrafico,
  type NumeracionDocumento,
  type OpcionesDocumento,
  type PestanaDocumento,
  type PresentacionDocumento,
  type TextoDocumento,
  type TipoNumeracion,
  type VistaPreviaRef,
  type EnfoqueOpcion,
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
  if (p.orden) {
    query.set("ORDEN", p.orden)
    query.set("DESC", String(Boolean(p.desc)))
  }
  query.set("PAGE", String(p.page))
  query.set("SIZE", String(p.pageSize))
  return query.toString()
}

/**
 * Body de la vista previa (`POST /reportes/documento-vista-previa`): los filtros viajan bajo `filters`; `TEXTO` solo si hay texto
 * sin guardar y `BASE` para la plantilla base, con un establecimiento de ejemplo.
 */
export const toVistaPreviaFilters = ({ id, establecimiento, texto, borrador, base }: VistaPreviaRef) => ({
  ID: id,
  ...(base ? { BASE: true } : {}),
  ...(establecimiento != null ? { ESTABLECIMIENTO: establecimiento } : {}),
  ...(texto != null ? { TEXTO: texto } : {}),
  ...borrador,
})

/** Lo que aún no se guarda, con la forma del `PUT`: el texto aparte y las demás pestañas como JSON. */
export function toBorradorVistaPrevia(ref: DocumentoRef, borrador: BorradorDocumento, cambios: SeccionesModificadas) {
  const { ESTABLECIMIENTO: _establecimiento, TEXTO, ...resto } = toGuardarBody(ref, borrador, cambios)
  return { texto: TEXTO, borrador: resto as Record<string, string> }
}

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

interface PresentacionRow extends PestanaBasicaRow {
  admite_margenes?: boolean
  requiere_modelo?: boolean
  marca_agua?: number | string | null
  marca_agua_nombre?: string | null
  margen_mm?: number | string | null
  margen_base_mm?: number | string | null
  fk_modelo?: number | string | null
  modelo?: string | null
  modelos?: ModeloOpcionRow[]
  tamanio_papel?: string | null
  orientacion?: string | null
}

interface NumeracionRow extends PestanaBasicaRow {
  tipo?: string | null
  libro_en_curso?: number | string | null
  siguiente_folio?: number | string | null
  ultimo_folio?: number | string | null
  libro_nuevo_cada?: string | null
  siguiente_numero?: number | string | null
  ultimo_numero?: number | string | null
  ultimo_texto?: string | null
  prefijo?: string | null
  reinicio?: string | null
}

interface OpcionRow {
  codigo: string
  etiqueta: string
  enfoque: string | null
  valor_base: boolean
  valor: boolean
}

interface OpcionesRow extends PestanaBasicaRow {
  opciones?: OpcionRow[]
}

/** Fila de `GET /configuracion-reportes/documentos/:ID/modelos-opciones`. */
export interface ModeloOpcionRow {
  id: number | string
  nombre: string
  predeterminado: boolean
  fk_archivo?: number | string | null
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
  presentacion: PresentacionRow | string
  numeracion: NumeracionRow | string
  opciones: OpcionesRow | string
}

/** Fila de `GET /configuracion-reportes/documentos/:ID/funcionarios-opciones`. */
export interface FuncionarioOpcionRow {
  fk_tfuncionario: number | string
  nombre: string
  documento: string | null
  protegido: boolean
}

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

export const numeroONulo = (valor: number | string | null | undefined) => (valor != null && valor !== "" ? Number(valor) : null)

export const toModeloGrafico = (row: ModeloOpcionRow): ModeloGrafico => ({
  id: Number(row.id),
  nombre: row.nombre,
  predeterminado: Boolean(row.predeterminado),
  fkArchivo: numeroONulo(row.fk_archivo),
})

const toPresentacion = (row: PresentacionRow): PresentacionDocumento => ({
  admite: Boolean(row.admite),
  ajustable: Boolean(row.ajustable),
  admiteMargenes: Boolean(row.admite_margenes),
  requiereModelo: Boolean(row.requiere_modelo),
  marcaAgua: numeroONulo(row.marca_agua),
  marcaAguaNombre: row.marca_agua_nombre ?? null,
  margenMm: numeroONulo(row.margen_mm),
  margenBaseMm: numeroONulo(row.margen_base_mm),
  fkModelo: numeroONulo(row.fk_modelo),
  modelo: row.modelo ?? null,
  modelos: (row.modelos ?? []).map(toModeloGrafico),
  tamanioPapel: row.tamanio_papel ?? null,
  orientacion: row.orientacion ?? null,
})

const toNumeracion = (row: NumeracionRow): NumeracionDocumento => ({
  admite: Boolean(row.admite),
  ajustable: Boolean(row.ajustable),
  tipo: row.tipo === "LIBRO" || row.tipo === "NUMERO" ? (row.tipo as TipoNumeracion) : null,
  libroEnCurso: numeroONulo(row.libro_en_curso),
  siguienteFolio: numeroONulo(row.siguiente_folio),
  ultimoFolio: numeroONulo(row.ultimo_folio),
  libroNuevoCada: row.libro_nuevo_cada ?? null,
  siguienteNumero: numeroONulo(row.siguiente_numero),
  ultimoNumero: numeroONulo(row.ultimo_numero),
  ultimoTexto: row.ultimo_texto ?? null,
  prefijo: row.prefijo ?? null,
  reinicio: row.reinicio ?? null,
})

const toOpciones = (row: OpcionesRow): OpcionesDocumento => ({
  admite: Boolean(row.admite),
  ajustable: Boolean(row.ajustable),
  opciones: (row.opciones ?? []).map((o) => ({
    codigo: o.codigo,
    etiqueta: o.etiqueta,
    enfoque: (o.enfoque as EnfoqueOpcion | null) || null,
    valorBase: Boolean(o.valor_base),
    valor: Boolean(o.valor),
  })),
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
    presentacion: toPresentacion(jsonDe(row.presentacion)),
    numeracion: toNumeracion(jsonDe(row.numeracion)),
    opciones: toOpciones(jsonDe(row.opciones)),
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

export const toOpcionBody = (o: BorradorOpcion) => ({ CODIGO: o.codigo, VALOR: o.valor })

/** Secciones del borrador que cambiaron: solo ellas viajan en el `PUT`. */
export interface SeccionesModificadas {
  texto: boolean
  firmas: boolean
  encargados: boolean
  presentacion: boolean
  numeracion: boolean
  opciones: boolean
}

const enteroODeTexto = (texto: string) => (texto.trim() === "" ? null : Number(texto))

/** Marca de agua, márgenes y modelo viajan juntos; el back toma lo que llega NULL como «sin marca», «los de la base» y «sin modelo». */
export const toPresentacionBody = (p: BorradorDocumento["presentacion"]) => ({
  MARCA_AGUA: p.marcaAgua,
  MARGEN_MM: enteroODeTexto(p.margenMm),
  FK_MODELO: p.fkModelo,
})

/** Un libro manda libro, folio y cuándo abre otro; un documento numerado, número, prefijo y reinicio: el back rechaza los campos del otro tipo. */
export const toNumeracionBody = (n: BorradorDocumento["numeracion"]) =>
  n.tipo === "LIBRO"
    ? { LIBRO_EN_CURSO: enteroODeTexto(n.libroEnCurso), SIGUIENTE_FOLIO: enteroODeTexto(n.siguienteFolio), LIBRO_NUEVO_CADA: n.libroNuevoCada }
    : { SIGUIENTE_NUMERO: enteroODeTexto(n.siguienteNumero), PREFIJO: n.prefijo.trim() || null, REINICIO: n.reinicio }

/**
 * Body de `PUT /configuracion-reportes/documentos/:ID`: lo que no se manda no se toca; las listas reemplazan a las guardadas.
 * Todo menos el texto y el establecimiento es JSONB y viaja serializado (`aJsonb`).
 */
export function toGuardarBody({ establecimiento }: DocumentoRef, borrador: BorradorDocumento, cambios: SeccionesModificadas) {
  return {
    ...(establecimiento != null ? { ESTABLECIMIENTO: establecimiento } : {}),
    ...(cambios.texto ? { TEXTO: borrador.texto } : {}),
    ...(cambios.firmas ? { FIRMAS: aJsonb(borrador.firmas.map(toFirmanteBody)) } : {}),
    ...(cambios.encargados ? { ENCARGADOS: aJsonb(borrador.encargados.map(toEncargadoBody)) } : {}),
    ...(cambios.presentacion ? { PRESENTACION: aJsonb(toPresentacionBody(borrador.presentacion)) } : {}),
    ...(cambios.numeracion ? { NUMERACION: aJsonb(toNumeracionBody(borrador.numeracion)) } : {}),
    ...(cambios.opciones ? { OPCIONES: aJsonb(borrador.opciones.map(toOpcionBody)) } : {}),
  }
}
