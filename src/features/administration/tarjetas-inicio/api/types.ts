/** Tarjetas del Inicio (Administración del Sistema, Sección 4.5; Reglas 52 a 55). */

export type OrigenTarjeta = "BASE" | "PROPIA"
export type EstadoTarjeta = "BORRADOR" | "PUBLICADA" | "ARCHIVADA"
export type BloqueTarjeta = "ATENCION" | "INDICADORES"
export type QueMide = "INDICADOR" | "CONTEO"
export type Grafica = "CIFRA" | "CIFRA_LINEA" | "CIFRA_TENDENCIA" | "CIFRA_BARRAS" | "CIFRA_LISTA" | "CIFRA_MAPA"
export type OrdenLista = "RECIENTE" | "ANTIGUA" | "PLAZO" | "TEXTO"
export type EscalaColor = "RELATIVA" | "PORCENTAJE"
export type EstiloCifra = "GRANDE" | "ANILLO"
export type EstiloTendencia = "LINEA" | "AREA"
export type Barras = "NORMALES" | "APILADAS"
export type CompararCon = "PERIODO_EVALUACION" | "PERIODO_ACADEMICO" | "MES" | "ANIO"
export type MostrarComo = "CANTIDAD" | "PORCENTAJE" | "AMBOS"
export type Lectura = "MAYOR_MEJOR" | "MAYOR_PEOR" | "SIN_JUICIO"

export const ORIGEN_LABELS: Record<OrigenTarjeta, string> = { BASE: "Base", PROPIA: "Propia" }
export const ESTADO_LABELS: Record<EstadoTarjeta, string> = {
  BORRADOR: "Borrador",
  PUBLICADA: "Publicada",
  ARCHIVADA: "Archivada",
}
export const BLOQUE_LABELS: Record<BloqueTarjeta, string> = {
  INDICADORES: "Indicadores y gráficas",
  ATENCION: "Requiere su atención",
}
export const QUE_MIDE_LABELS: Record<QueMide, string> = { INDICADOR: "Indicador", CONTEO: "Conteo de un listado" }
export const GRAFICA_LABELS: Record<Grafica, string> = {
  CIFRA: "Cifra",
  CIFRA_LINEA: "Cifra con línea de cantidad",
  CIFRA_TENDENCIA: "Cifra con tendencia",
  CIFRA_BARRAS: "Cifra con barras",
  CIFRA_LISTA: "Cifra con lista",
  CIFRA_MAPA: "Cifra con mapa de calor",
}
export const ORDEN_LISTA_LABELS: Record<OrdenLista, string> = {
  RECIENTE: "Más reciente primero",
  ANTIGUA: "Más antigua primero",
  PLAZO: "Plazo más próximo primero",
  TEXTO: "Por texto de la fila",
}
export const ESCALA_COLOR_LABELS: Record<EscalaColor, string> = {
  RELATIVA: "Relativa al valor mayor",
  PORCENTAJE: "Porcentaje fijo",
}
export const ESTILO_CIFRA_LABELS: Record<EstiloCifra, string> = { GRANDE: "Cifra grande", ANILLO: "Anillo" }
export const ESTILO_TENDENCIA_LABELS: Record<EstiloTendencia, string> = { LINEA: "Línea", AREA: "Área" }
export const BARRAS_LABELS: Record<Barras, string> = { NORMALES: "Normales", APILADAS: "Apiladas" }
export const COMPARAR_CON_LABELS: Record<CompararCon, string> = {
  PERIODO_EVALUACION: "Período de Evaluación anterior",
  PERIODO_ACADEMICO: "Período Académico anterior",
  MES: "Mes anterior",
  ANIO: "Año anterior",
}
export const MOSTRAR_COMO_LABELS: Record<MostrarComo, string> = {
  CANTIDAD: "Cantidad",
  PORCENTAJE: "Porcentaje",
  AMBOS: "Ambos",
}
export const LECTURA_LABELS: Record<Lectura, string> = {
  MAYOR_MEJOR: "Mayor es mejor",
  MAYOR_PEOR: "Mayor es peor",
  SIN_JUICIO: "Sin juicio",
}

/** Configuración de la tarjeta: lo que se guarda (los opcionales dependen de Qué mide y Gráfica). */
export interface TarjetaConfig {
  titulo: string
  ficha: string
  bloque: BloqueTarjeta
  queMide: QueMide
  indicador: string | null
  listado: string | null
  agruparPor: string | null
  filtrosFijos: string[]
  grafica: Grafica
  mensaje: string | null
  textoFila: string | null
  detalleFila: string | null
  ordenLista: OrdenLista | null
  agruparColumnasPor: string | null
  escalaColor: EscalaColor | null
  estiloCifra: EstiloCifra | null
  estiloTendencia: EstiloTendencia | null
  barras: Barras | null
  mostrarNivel: boolean
  nivelMedio: number | null
  nivelAlto: number | null
  mostrarVariacion: boolean
  compararCon: CompararCon | null
  mostrarComo: MostrarComo | null
  lectura: Lectura | null
  rotuloNivel: string | null
  roles: number[]
}

export interface Tarjeta extends TarjetaConfig {
  pkTarjeta: number
  origen: OrigenTarjeta
  estado: EstadoTarjeta
  /** Una tarjeta publicada alguna vez no se elimina: se archiva (Regla 55). */
  publicadaAlgunaVez: boolean
  /** Nombre de la vista de origen (destino de Ver ›), para los avisos de Publicar y de Asignar. */
  vistaOrigen: string
  /** Personas que reciben la tarjeta: suma de las personas de sus roles. */
  personas: number
  /** Por qué una propia no se puede mostrar todavía (lo calcula el back); `null` o ausente si se puede. */
  noPublicable?: string | null
}

/** Uno de los indicadores del Anexo B. Fija su cálculo, su lectura y su vista de origen. */
export interface IndicadorOpcion {
  codigo: string
  nombre: string
  vistaOrigen: string
  lectura: Lectura
  /** Mensaje bajo la cifra que trae el indicador. */
  mensaje: string
  /** Tiene numerador y denominador (permite Cifra con línea de cantidad y Mostrar nivel). */
  porcentaje: boolean
  /** Tiene una fecha para ordenar por período (permite Cifra con tendencia). */
  conFecha: boolean
  /** Categorías por las que se puede agrupar. */
  categorias: ColumnaOpcion[]
}

export interface ColumnaOpcion {
  codigo: string
  nombre: string
  /** Valores de ejemplo para la vista previa. */
  valores: string[]
}

export interface FiltroOpcion {
  codigo: string
  nombre: string
  valores: string[]
}

/** Un listado elegible (Regla 54). */
export interface ListadoOpcion {
  codigo: string
  /** «Módulo › Vista». */
  nombre: string
  categorias: ColumnaOpcion[]
  /** Columnas sin datos personales: Texto de la fila. */
  columnasTexto: ColumnaOpcion[]
  /** Columnas para Detalle de la fila (fecha, estado, plazo). */
  columnasDetalle: ColumnaOpcion[]
  filtros: FiltroOpcion[]
  conPlazo: boolean
  conFecha: boolean
  /** Acepta los filtros del Inicio; si no, la tarjeta no se puede publicar (Regla 54). */
  aceptaFiltros: boolean
}

export interface RolOpcion {
  pkRol: number
  nombre: string
  personas: number
}

export interface CatalogosTarjeta {
  indicadores: IndicadorOpcion[]
  listados: ListadoOpcion[]
  roles: RolOpcion[]
}

export interface Resultado<T> {
  resultado: T
}

/** Texto de la columna Gráfica: el patrón con su estilo, como en el listado del prototipo. */
export function graficaEtiqueta(t: Pick<TarjetaConfig, "grafica" | "estiloCifra" | "estiloTendencia" | "barras">) {
  switch (t.grafica) {
    case "CIFRA_LINEA":
      return t.estiloCifra === "ANILLO" ? "Anillo" : "Cifra con línea de cantidad"
    case "CIFRA_TENDENCIA":
      return t.estiloTendencia === "AREA" ? "Área por período" : "Línea por período"
    case "CIFRA_BARRAS":
      return t.barras === "APILADAS" ? "Barras apiladas" : "Barras horizontales"
    case "CIFRA_LISTA":
      return "Cifra con lista"
    case "CIFRA_MAPA":
      return "Mapa de calor"
    default:
      return "Cifra"
  }
}

export const LIMITES = {
  titulo: { min: 5, max: 60 },
  ficha: { min: 20, max: 400 },
  mensaje: { min: 10, max: 80 },
  rotulo: { min: 5, max: 40 },
  filtros: 3,
} as const

export const MENSAJES = {
  guardada: "Tarjeta guardada.",
  publicada: "Tarjeta publicada.",
  archivada: "Tarjeta archivada.",
  desarchivada: "Tarjeta desarchivada.",
  eliminada: "Tarjeta eliminada.",
  roles: "Roles de la tarjeta guardados.",
  duplicada: "Tarjeta duplicada.",
  tituloRepetido: "Ya existe una tarjeta con ese título.",
  sinRoles: "Elija al menos un rol para publicarla.",
} as const
