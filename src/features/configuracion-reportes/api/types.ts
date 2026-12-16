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

export interface DocumentosParams {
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

/** Pestañas que esta fase no dibuja: solo se sabe si el documento las admite y si se pueden ajustar. */
export interface PestanaBasica {
  admite: boolean
  ajustable: boolean
}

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
  presentacion: PestanaBasica
  numeracion: PestanaBasica
  opciones: PestanaBasica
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

/** Lo que el formulario edita del documento: una sección por pestaña (la fase 3 suma las suyas). */
export interface BorradorDocumento {
  texto: string
  firmas: Firmante[]
  encargados: Encargado[]
}
