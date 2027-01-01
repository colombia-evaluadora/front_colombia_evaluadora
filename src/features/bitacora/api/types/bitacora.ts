/** Módulos auditados, con el código que usa el back (`MODULO`). */
export const BITACORA_MODULOS = {
  ESTABLECIMIENTO: "Establecimiento",
  COBERTURA: "Cobertura Educativa",
  GESTION_ACADEMICA: "Gestión Académica",
  GESTION_ESTUDIANTIL: "Gestión Estudiantil",
  /** B.1.EVA.1: sus valoraciones son información reservada; se registra la consulta de terceros. */
  EVALUACION_DESEMPENO: "Evaluación del Desempeño",
  COMUNICACIONES: "Comunicaciones",
  /** Regla 28: los roles territoriales no lo ven (V899). */
  CONFIGURACION_REPORTES: "Configuración de Reportes",
  ADMINISTRACION: "Administración del Sistema",
} as const

export type BitacoraModulo = keyof typeof BITACORA_MODULOS

/** Permiso de cada módulo: menús ocultos de V899, que el rol tiene aunque no salgan en el menú lateral. */
export const BITACORA_MODULO_MENU: Record<BitacoraModulo, string> = {
  ESTABLECIMIENTO: "BITACORA_ESTABLECIMIENTO",
  COBERTURA: "BITACORA_COBERTURA",
  GESTION_ACADEMICA: "BITACORA_GESTION_ACADEMICA",
  GESTION_ESTUDIANTIL: "BITACORA_GESTION_ESTUDIANTIL",
  EVALUACION_DESEMPENO: "BITACORA_EVALUACION_DESEMPENO",
  COMUNICACIONES: "BITACORA_COMUNICACIONES",
  CONFIGURACION_REPORTES: "BITACORA_CONFIG_REPORTES",
  ADMINISTRACION: "BITACORA_ADMINISTRACION",
}
export const BITACORA_DOCUMENTOS_MENU = "BITACORA_DOCUMENTOS"

/** El módulo se elige dentro de la Bitácora: su ruta es `/app/registro-de-actividad/bitacora/{slug}`. */
export const BITACORA_MODULO_SLUG: Record<BitacoraModulo, string> = {
  ESTABLECIMIENTO: "establecimiento",
  COBERTURA: "cobertura-educativa",
  GESTION_ACADEMICA: "gestion-academica",
  GESTION_ESTUDIANTIL: "gestion-estudiantil",
  EVALUACION_DESEMPENO: "evaluacion-del-desempeno",
  CONFIGURACION_REPORTES: "configuracion-de-reportes",
  ADMINISTRACION: "administracion-del-sistema",
  COMUNICACIONES: "comunicaciones",
}

/** Slug de la ruta → módulo; un slug desconocido cae en Establecimiento. */
export function moduloDeSlug(slug: string | undefined): BitacoraModulo {
  const par = Object.entries(BITACORA_MODULO_SLUG).find(([, s]) => s === slug)
  return (par?.[0] as BitacoraModulo | undefined) ?? "ESTABLECIMIENTO"
}

export const BITACORA_MODULO_IDS = Object.keys(BITACORA_MODULOS) as BitacoraModulo[]

/**
 * Módulos cuyos registros tienen sede y jornada. Administración es global y Comunicaciones (chat,
 * foros y actividades) cuelga del establecimiento del canal, sin sede (V565, ruta CANAL); Configuración de
 * Reportes es global o del establecimiento (V899): ahí no se
 * filtra ni se muestra sede/jornada.
 */
export function moduloConSedeJornada(modulo: BitacoraModulo) {
  return modulo !== "ADMINISTRACION" && modulo !== "COMUNICACIONES" && modulo !== "CONFIGURACION_REPORTES"
}

export const BITACORA_ACCIONES = {
  CREAR: "Crear",
  MODIFICAR: "Modificar",
  CAMBIO_ESTADO: "Cambio de estado",
  ELIMINAR: "Eliminar",
  RESTAURACION: "Restauración",
  /** Consulta registrada (p. ej. la de quien no es el evaluador ni el evaluado, B.1.EVA.1). */
  CONSULTA: "Consulta",
  GENERACION_DESCARGA: "Generación o descarga",
  EXPORTAR: "Exportación",
  /** Solo en Administración del Sistema (B.7.LIS.1): inicios de sesión, bloqueos, cambios de contraseña… */
  ACCESO: "Acceso",
  /** Solo en Comunicaciones (B.1.COM.1): suspensiones de la mensajería y conversaciones reportadas. */
  SUSPENDER: "Suspender",
  LEVANTAR: "Levantar",
  REPORTAR: "Reportar",
} as const

export type BitacoraAccion = keyof typeof BITACORA_ACCIONES

export const BITACORA_ACCION_IDS = Object.keys(BITACORA_ACCIONES) as BitacoraAccion[]

const ACCIONES_DE_UN_MODULO: Partial<Record<BitacoraAccion, BitacoraModulo>> = {
  ACCESO: "ADMINISTRACION",
  SUSPENDER: "COMUNICACIONES",
  LEVANTAR: "COMUNICACIONES",
  REPORTAR: "COMUNICACIONES",
}

/** Acciones que se ofrecen en el filtro de un módulo: algunas solo existen en el suyo. */
export function accionesDe(modulo: BitacoraModulo): BitacoraAccion[] {
  return BITACORA_ACCION_IDS.filter((a) => (ACCIONES_DE_UN_MODULO[a] ?? modulo) === modulo)
}

/** Administración del Sistema con solo la acción Acceso: la tabla de accesos (B.7.LIS.1). */
export function esVistaAccesos(modulo: BitacoraModulo, acciones: string[]) {
  return modulo === "ADMINISTRACION" && acciones.length === 1 && acciones[0] === "ACCESO"
}

/** Datos de un evento Acceso (B.7.LIS.1). */
export interface AccesoDatos {
  documento: string
  tipoCuenta: string
  /** «Inicio de sesión exitoso · perfil Funcionario», «Cuenta bloqueada», «Cambio de contraseña»… */
  evento: string
  ip: string | null
  navegador: string | null
}

export type TipoRestauracion = "RESTAURAR_VALOR" | "RECUPERAR_REGISTRO"

export const TIPO_RESTAURACION_LABEL: Record<TipoRestauracion, string> = {
  RESTAURAR_VALOR: "Restaurar valor",
  RECUPERAR_REGISTRO: "Recuperar registro eliminado",
}

export interface BitacoraEntidad {
  codigo: string
  nombre: string
}

export interface BitacoraCambio {
  campo: string
  anterior: string | null
  nuevo: string | null
  /** Valor que tiene hoy el campo (`null` si el registro ya no existe). */
  actual?: string | null
}

export interface EventoPosterior {
  pk: string
  fecha: string
  usuario: string
  sede: string | null
  accion: string
  campo: string | null
}

/** El evento que deshizo una Restauración (B.1.DET.2). */
export interface EventoOriginal {
  fecha: string
  usuario: string
  rol: string | null
  sede: string | null
  accion: BitacoraAccion
}

/** Una fila del listado (ClickHouse). */
export interface BitacoraEvento {
  /** `lsn-seq`. */
  id: string
  fecha: Date
  usuario: { nombre: string; documento: string | null; rol: string | null }
  esSistema: boolean
  sede: string | null
  jornada: string | null
  /** De una entidad global (sin establecimiento); solo le llegan al Superadministrador. */
  esGlobal?: boolean
  entidad: string
  registro: string
  accion: BitacoraAccion
  /**
   * Qué se hizo, en palabras del módulo que escribió (`app.etiqueta`, V571): "Agregar a Ana al
   * grupo Feria", "Actualización del funcionario …". `null` si no la dejó.
   */
  descripcion: string | null
  /** Columnas que cambiaron, sin nombre legible (los legibles vienen del estado). */
  campos: string[]
  motivo: string | null
  tipoRestauracion: TipoRestauracion | null
  motivoBloqueoEvento: string | null
  /** El registro sigue como lo dejó el evento. */
  vigente: boolean
  eventosPosteriores: EventoPosterior[]
  /** Solo en una Restauración: el evento que deshizo. */
  eventoOriginal: EventoOriginal | null
  /** Solo en un evento Acceso. */
  acceso: AccesoDatos | null
  /**
   * Información reservada (B.4.LIS.1, B.1.EVA.2): la bitácora guarda quién y cuándo, no los valores. No se
   * muestran ni se restauran.
   */
  reservado: boolean
  /**
   * Registro ya anonimizado en Conservación de datos (S, 6.4): también llega como reservado, pero para todos
   * los usuarios. La bitácora conserva los valores y no los muestra.
   */
  anonimizado?: boolean
}

/** Una fila del Resumen por módulo (B.1.LIS.1a): cuántos eventos de cada acción hubo en cada módulo. */
export interface BitacoraResumenFila {
  modulo: BitacoraModulo
  accion: BitacoraAccion
  cantidad: number
}

/** Lo que agrega `sso-admin /estado` para cada evento de la página. */
export interface BitacoraEstado {
  id: string
  cambios: BitacoraCambio[]
  vista: string | null
  /** Permisos de Guardar en la vista dueña (Regla 18) y catálogo. */
  puede: boolean
  motivoBloqueo: string | null
  /** Eliminar: cuándo y quién creó el registro (B.1.DET.1). */
  creado?: { fecha: string; por: string } | null
  acceso?: AccesoDatos | null
  /** Nombre legible del registro cuando el listado solo tiene su número. */
  registro?: string | null
  eventoOriginal?: EventoOriginal | null
  /** Recuperar (B.1.RES.3/RES.4): validaciones previas que el modal muestra antes de Restaurar. */
  validaciones?: ValidacionesPrevias | null
}

export interface ValidacionesPrevias {
  dependencias: { ok: boolean; mensaje: string }
  reglas: { ok: boolean; motivo: string | null }
}

export interface BitacoraPagina {
  rows: BitacoraEvento[]
  totalCount: number
  pageCount: number
}
