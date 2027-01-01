export const ESTADOS_DOCUMENTO = ["BASE", "AJUSTADO"] as const
export type EstadoDocumento = (typeof ESTADOS_DOCUMENTO)[number]

export const ETIQUETA_ESTADO_DOCUMENTO: Record<EstadoDocumento, string> = {
  BASE: "Base",
  AJUSTADO: "Ajustado",
}

/** Módulos de `TDOCUMENTO_BASE.MODULO` (CHECK del back): no hay endpoint de módulos todavía (pendientes-back.md). */
export const MODULOS_DOCUMENTO = ["Cobertura Educativa", "Gestión Estudiantil", "Gestión Académica", "Evaluación del Desempeño"] as const

export interface DocumentoResumen {
  id: number
  codigo: string
  nombre: string
  modulo: string
  estado: EstadoDocumento
  /** `YYYY-MM-DDTHH:mm:ss` del back; null mientras el documento usa la base. */
  ultimaModificacion: string | null
  puedeConfigurar: boolean
  puedeRestablecer: boolean
  restablecible: boolean
}

/** Columnas por las que ordena el listado (`ORDEN` del back). */
export const ORDENES_DOCUMENTO = ["DOCUMENTO", "MODULO", "ESTADO", "ULTIMA_MODIFICACION"] as const
export type OrdenDocumento = (typeof ORDENES_DOCUMENTO)[number]

export interface DocumentosParams {
  orden?: OrdenDocumento
  desc?: boolean
  buscar: string
  modulo: string
  estado: EstadoDocumento | ""
  /** Solo lo elige el Superadministrador; los demás ven el suyo. */
  establecimiento: number | null
  page: number
  pageSize: number
}

export interface EstablecimientoOpcion {
  id: number
  nombre: string
}

export interface DocumentoRef {
  id: number
  establecimiento: number | null
}

/** Vista previa del documento: con `texto` se previsualiza el texto aún sin guardar. */
export interface VistaPreviaRef extends DocumentoRef {
  texto?: string
  /** Las demás pestañas sin guardar (`FIRMAS`, `ENCARGADOS`, `PRESENTACION`, `NUMERACION`, `OPCIONES`), como JSON. */
  borrador?: Record<string, string>
  /** La plantilla base (R.2), no la versión de un establecimiento. */
  base?: boolean
}

export const PESTANAS_DOCUMENTO = ["TEXTO", "FIRMAS", "PRESENTACION", "NUMERACION", "OPCIONES"] as const
export type PestanaDocumento = (typeof PESTANAS_DOCUMENTO)[number]

export const ETIQUETA_PESTANA: Record<PestanaDocumento, string> = {
  TEXTO: "Texto",
  FIRMAS: "Firmas",
  PRESENTACION: "Presentación",
  NUMERACION: "Numeración",
  OPCIONES: "Opciones",
}

/** `TLISTA_VALOR` de `CARGO_FIRMANTE`, comparados por texto (V830.2). */
export const CARGOS_FIRMANTE = ["RECTOR", "SECRETARIO", "COORDINADOR", "RESPONSABLE_GRUPO", "OTRO_FUNCIONARIO"] as const
export type CargoFirmante = (typeof CARGOS_FIRMANTE)[number]

export const ETIQUETA_CARGO_FIRMANTE: Record<CargoFirmante, string> = {
  RECTOR: "Rector(a)",
  SECRETARIO: "Secretario(a)",
  COORDINADOR: "Coordinador",
  RESPONSABLE_GRUPO: "Responsable de grupo",
  OTRO_FUNCIONARIO: "Otro funcionario",
}

/** `TLISTA_VALOR` de `ORIGEN_FIRMANTES`: de dónde sale un firmante que no se resuelve por cargo. */
export const ETIQUETA_ORIGEN_FIRMANTE: Record<string, string> = {
  ESTABLECIMIENTO: "Establecimiento",
  GRUPO_ESTUDIANTE: "Grupo del estudiante",
  MATRICULA: "Matrícula",
  QUIEN_GENERA: "Quien genera",
  PARTICIPANTES_ACTA: "Participantes del acta",
}

/** Solo con estos cargos se elige el funcionario; los demás los resuelve el sistema (Regla 3). */
export const CARGOS_CON_FUNCIONARIO: readonly CargoFirmante[] = ["COORDINADOR", "OTRO_FUNCIONARIO"]

export const MAXIMO_FIRMANTES = 3

export interface CampoDocumento {
  etiqueta: string
  obligatorio: boolean
}

export interface TextoDocumento {
  admite: boolean
  ajustable: boolean
  texto: string
  textoBase: string
  /** La plantilla base trae una redacción provisional, por confirmar. */
  textoProvisional: boolean
  campos: CampoDocumento[]
}

export interface Firmante {
  orden: number
  /** Sin cargo: el firmante sale de un origen (Matrícula, Quien genera, Participantes del acta). */
  cargo: CargoFirmante | null
  cargoNombre: string | null
  origen: string | null
  /** El funcionario lo fija el sistema (Establecimiento): se ve con candado. */
  protegido: boolean
  fkFuncionario: number | null
  funcionario: string | null
  cargoMostrado: string
  sinFuncionario: boolean
}

export interface Encargado {
  cargo: CargoFirmante
  cargoNombre: string
  fkFuncionario: number
  funcionario: string
  cargoMostrado: string
  /** `YYYY-MM-DD`. */
  desde: string
  hasta: string
}

export interface FirmasDocumento {
  admite: boolean
  ajustable: boolean
  /** Firmas fijas de la plantilla base (Regla 3). */
  soloLectura: boolean
  maximo: number
  firmantes: Firmante[]
  encargados: Encargado[]
}

/** Toda pestaña dice si el documento la admite y si la plantilla base deja ajustarla. */
export interface PestanaBasica {
  admite: boolean
  ajustable: boolean
}

export interface ModeloGrafico {
  id: number
  nombre: string
  predeterminado: boolean
  /** `pk_tarchivo` de la imagen del modelo, si tiene. */
  fkArchivo: number | null
}

export interface PresentacionDocumento extends PestanaBasica {
  /** El carné no ofrece márgenes. */
  admiteMargenes: boolean
  /** Los documentos de nivel G exigen un modelo gráfico. */
  requiereModelo: boolean
  /** `pk_tarchivo` de la marca de agua guardada. */
  marcaAgua: number | null
  marcaAguaNombre: string | null
  margenMm: number | null
  /** El margen de la plantilla base, el que rige con el campo vacío. */
  margenBaseMm: number | null
  fkModelo: number | null
  modelo: string | null
  modelos: ModeloGrafico[]
  tamanioPapel: string | null
  orientacion: string | null
}

export const TIPOS_NUMERACION = ["LIBRO", "NUMERO"] as const
export type TipoNumeracion = (typeof TIPOS_NUMERACION)[number]

export interface NumeracionDocumento extends PestanaBasica {
  tipo: TipoNumeracion | null
  libroEnCurso: number | null
  siguienteFolio: number | null
  ultimoFolio: number | null
  /** `TLISTA_VALOR.VALOR` de `LIBRO_NUEVO_CADA`. */
  libroNuevoCada: string | null
  siguienteNumero: number | null
  ultimoNumero: number | null
  /** Último número emitido ya con su formato (p. ej. `CE-2027-0012`). */
  ultimoTexto: string | null
  prefijo: string | null
  /** `TLISTA_VALOR.VALOR` de `REINICIO_NUMERACION`. */
  reinicio: string | null
}

export const ENFOQUES_OPCION = ["EVALUATIVO", "FORMATIVO"] as const
export type EnfoqueOpcion = (typeof ENFOQUES_OPCION)[number]

export interface OpcionDocumento {
  codigo: string
  etiqueta: string
  enfoque: EnfoqueOpcion | null
  valorBase: boolean
  valor: boolean
}

export interface OpcionesDocumento extends PestanaBasica {
  opciones: OpcionDocumento[]
}

/** `TLISTA_VALOR` de `LIBRO_NUEVO_CADA` y `REINICIO_NUMERACION`: el catálogo llega por el endpoint de listas, no se fija aquí. */
export const CATEGORIA_LIBRO_NUEVO_CADA = "LIBRO_NUEVO_CADA"
export const CATEGORIA_REINICIO_NUMERACION = "REINICIO_NUMERACION"
/** `REINICIO_NUMERACION.VALOR` con el que el número lleva el año (V830.2). */
export const REINICIO_CADA_ANIO = "CADA_ANIO_LECTIVO"
export const REINICIO_CONTINUO = "CONTINUO"

export interface DocumentoDetalle {
  id: number
  codigo: string
  nombre: string
  modulo: string
  estado: EstadoDocumento
  ultimaModificacion: string | null
  soloLectura: boolean
  restablecible: boolean
  puedeRestablecer: boolean
  establecimientoId: number
  establecimiento: string
  pestanas: PestanaDocumento[]
  texto: TextoDocumento
  firmas: FirmasDocumento
  presentacion: PresentacionDocumento
  numeracion: NumeracionDocumento
  opciones: OpcionesDocumento
}

export interface FuncionarioOpcion {
  id: number
  nombre: string
  documento: string
  protegido: boolean
}

export interface FuncionariosOpcionesParams extends DocumentoRef {
  cargo: CargoFirmante | ""
  buscar: string
}

export interface BorradorPresentacion {
  marcaAgua: number | null
  /** Nombre del archivo recién subido, para mostrarlo mientras no se guarda. */
  marcaAguaNombre: string
  /** Vacío = los márgenes de la plantilla base. */
  margenMm: string
  fkModelo: number | null
}

/** Los números van como texto (lo que se teclea); `tipo` dice cuáles viajan. */
export interface BorradorNumeracion {
  tipo: TipoNumeracion | null
  libroEnCurso: string
  siguienteFolio: string
  libroNuevoCada: string
  siguienteNumero: string
  prefijo: string
  reinicio: string
}

export interface BorradorOpcion {
  codigo: string
  valor: boolean
}

/** Lo que el formulario edita del documento: una sección por pestaña. */
export interface BorradorDocumento {
  texto: string
  firmas: Firmante[]
  encargados: Encargado[]
  presentacion: BorradorPresentacion
  numeracion: BorradorNumeracion
  opciones: BorradorOpcion[]
}

/** Resultado de subir la marca de agua: el `pk_tarchivo` que luego referencia el guardado. */
export interface MarcaAguaSubida {
  id: number
  nombre: string
}

export interface MarcaAguaSubirVars extends DocumentoRef {
  archivo: File
}

/** Las dos pestañas de la página Documentos (R.1.ENC.1): el listado y el encabezado y pie del establecimiento. */
export const PESTANAS_PAGINA = ["DOCUMENTOS", "ENCABEZADO"] as const
export type PestanaPagina = (typeof PESTANAS_PAGINA)[number]

export const ETIQUETA_PESTANA_PAGINA: Record<PestanaPagina, string> = {
  DOCUMENTOS: "Documentos",
  ENCABEZADO: "Encabezado y pie",
}

/** `TLISTA_VALOR` de `TIPO_ENCABEZADO`, comparados por texto (V830.2). */
export const TIPOS_ENCABEZADO = ["ESTANDAR", "MEMBRETE_PROPIO"] as const
export type TipoEncabezado = (typeof TIPOS_ENCABEZADO)[number]

export const ETIQUETA_TIPO_ENCABEZADO: Record<TipoEncabezado, string> = {
  ESTANDAR: "Estándar",
  MEMBRETE_PROPIO: "Membrete propio",
}

export const LEMA_MAX = 150
export const TEXTO_PIE_MAX = 200

/** Datos del establecimiento con los que se arma la vista previa del encabezado y el pie. */
export interface DatosEstablecimientoEncabezado {
  nombre: string
  sede: string | null
  codigoDane: string | null
  nit: string | null
  resolucion: string | null
  municipio: string | null
  direccion: string | null
  telefono: string | null
  correo: string | null
  paginaWeb: string | null
  /** `pk_tarchivo` del escudo del establecimiento. */
  fkEscudo: number | null
}

export interface EncabezadoPie {
  establecimientoId: number
  tipo: TipoEncabezado
  encCodigoDane: boolean
  encNit: boolean
  encResolucion: boolean
  encSede: boolean
  encMunicipio: boolean
  lema: string
  pieDireccion: boolean
  pieTelefono: boolean
  pieCorreo: boolean
  piePaginaWeb: boolean
  textoPie: string
  fkMembrete: number | null
  membreteNombre: string | null
  /** Ya hay una configuración guardada; si no, llegan los valores por defecto. */
  ajustado: boolean
  soloLectura: boolean
  ultimaModificacion: string | null
  establecimiento: DatosEstablecimientoEncabezado
}

/** Lo que el formulario edita del encabezado y pie. */
export interface BorradorEncabezado {
  tipo: TipoEncabezado
  encCodigoDane: boolean
  encNit: boolean
  encResolucion: boolean
  encSede: boolean
  encMunicipio: boolean
  lema: string
  pieDireccion: boolean
  pieTelefono: boolean
  pieCorreo: boolean
  piePaginaWeb: boolean
  textoPie: string
  fkMembrete: number | null
  /** Nombre del archivo recién subido, para mostrarlo mientras no se guarda. */
  membreteNombre: string
}

export interface EncabezadoRef {
  establecimiento: number | null
}

export interface GuardarEncabezadoVars extends EncabezadoRef {
  borrador: BorradorEncabezado
}

/** Resultado de subir el membrete: el `pk_tarchivo` que luego referencia el guardado. */
export interface MembreteSubido {
  id: number
  nombre: string
}

export interface MembreteSubirVars extends EncabezadoRef {
  archivo: File
}
