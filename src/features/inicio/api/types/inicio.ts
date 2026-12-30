/**
 * Tipos de dominio del Inicio (Administración del Sistema, Sección 4.5; Guía de Diseño UX, Sección 23).
 * El back manda cada tarjeta con su patrón y sus datos; el front solo la dibuja. Contrato: docs/inicio/contrato-back.md.
 */

/** Valores de la lista `PERIODO_INICIO` (Regla 45). */
export type PeriodoInicio = "VIGENTE" | "ACUMULADO" | "PE1" | "PE2" | "PE3" | "PE4"

export interface OpcionFiltro {
  id: number
  nombre: string
}

/** Filtros de la cabecera que el rol puede usar; `null` = no aplica y no se dibuja. */
export interface FiltrosDisponibles {
  establecimiento: OpcionFiltro[] | null
  sede: OpcionFiltro[] | null
  jornada: OpcionFiltro[] | null
  nivelEducativo: OpcionFiltro[] | null
  gradoGrupo: OpcionFiltro[] | null
}

export type ModoConfiguracion = "EDITAR" | "CONSULTAR"

export interface ContextoInicio {
  nombre: string
  rol: string
  /** Funciones de Evaluación del Desempeño y designaciones («rector evaluador», «Responsable de grupo 7°A»). */
  designaciones: string[]
  /** «IE Central», «Secretaría de Educación», «Toda la instalación», «Sede Principal · Mañana». */
  ambito: string
  entornoPrueba: boolean
  filtros: FiltrosDisponibles
  puedePersonalizar: boolean
  /** Columna derecha del ATE (editar) y del STE (consultar); `null` para los demás roles. */
  configuracionInicio: { indicadoresApagados: ModoConfiguracion; corte: ModoConfiguracion } | null
}

/** Filtros elegidos en la cabecera; `null` = Todos/Todas. */
export interface FiltrosInicio {
  establecimiento: number | null
  sede: number | null
  jornada: number | null
  nivelEducativo: number | null
  gradoGrupo: number | null
  periodo: PeriodoInicio
  /** Portal del acudiente: la matrícula del estudiante de la zona (no va en la URL ni en la cabecera). */
  matricula?: number | null
}

export const FILTROS_INICIO_VACIOS: FiltrosInicio = {
  establecimiento: null,
  sede: null,
  jornada: null,
  nivelEducativo: null,
  gradoGrupo: null,
  periodo: "VIGENTE",
}

/** Patrones de tarjeta de la Guía, Sección 23 (0 a 5). */
export type PatronTarjeta =
  | "CIFRA" // 0: cifra con mensaje
  | "CIFRA_LINEA" // 1: cifra con línea de cantidad (y anillo opcional)
  | "CIFRA_TENDENCIA" // 2: cifra con tendencia y Ampliar
  | "CIFRA_BARRAS" // 3: cifra con barras y Ampliar
  | "CIFRA_LISTA" // 4: cifra con lista y Ampliar
  | "CIFRA_MAPA_CALOR" // 5: cifra con mapa de calor y Ampliar

export type ZonaTarjeta = "ATENCION" | "INDICADORES"

export type EstadoTarjeta = "CON_DATOS" | "SIN_DATOS_PERIODO" | "SIN_CASOS" | "FALTA_INSUMO"

/** Lectura de la cifra: decide los colores del nivel y de la variación. */
export type LecturaCifra = "MAYOR_MEJOR" | "MAYOR_PEOR" | "SIN_JUICIO"

export type ValorNivel = "BAJO" | "MEDIO" | "ALTO"

export type CompararCon = "PE_ANTERIOR" | "PA_ANTERIOR" | "MES_ANTERIOR" | "ANIO_ANTERIOR"

export interface FichaIndicador {
  queMide: string
  comoSeLee: string
  comoSeCalcula: string
}

export interface VerTarjeta {
  /** Ruta de la vista de origen (o del desglose) con el filtro aplicado. */
  ruta: string
  /** Nombre de la vista de destino, para el texto emergente «Ver …». */
  destino: string
  filtros: Record<string, unknown>
}

export interface EngranajeTarjeta {
  tipo: "INDICADOR" | "COMPARACION"
  modo: ModoConfiguracion
}

export interface CifraTarjeta {
  valor: number | null
  unidad: "PORCENTAJE" | "CANTIDAD" | "RANGO" | "DIAS" | "PROMEDIO"
  /** Texto ya armado para `RANGO` («5 a 29»). */
  texto: string | null
  estilo: "GRANDE" | "ANILLO"
  mensaje: string | null
  /** Solo con varias cifras: la de la primera es la de la tarjeta. */
  variacion?: VariacionTarjeta | null
}

export interface VariacionTarjeta {
  valor: number | null
  porcentaje: number | null
  mostrarComo: "CANTIDAD" | "PORCENTAJE" | "AMBOS"
  lectura: LecturaCifra
  base: CompararCon
  /** «12 menos que en el período académico anterior». */
  texto: string
}

export interface NivelTarjeta {
  /** «Nivel de deserción», «Nivel de intervención». */
  rotulo: string
  valor: ValorNivel
  lectura: LecturaCifra
  /** «Alto = más deserción». */
  textoLectura: string
  umbralMedio: number
  umbralAlto: number
}

export type TipoGrafica = "BARRAS" | "BARRAS_APILADAS" | "LINEA" | "AREA" | "MAPA_CALOR"

export interface SerieGrafica {
  id: string
  nombre: string
  /** Posición de la serie; el color lo decide el front (Guía, Sección 17). */
  tono: number
  /**
   * Series de valoraciones (Superior, Alto, Básico, Bajo…): aprobatorias en colores fríos y no aprobatorias en
   * cálidos, por posición (Administración, Regla 46). Sin tipo, el color sale del orden de las series.
   */
  tipo?: "APROBATORIA" | "NO_APROBATORIA" | null
}

export interface ValoracionBarra {
  nombre: string
  tipo: "APROBATORIA" | "NO_APROBATORIA"
}

export interface GraficaTarjeta {
  tipo: TipoGrafica
  titulo: string | null
  series: SerieGrafica[]
  /** Filas de las barras, puntos de la línea o filas del mapa de calor. */
  categorias: string[]
  /** Solo en el mapa de calor. */
  columnas: string[] | null
  /** `[categoria][serie]`; en el mapa de calor, `[fila][columna]`. */
  valores: (number | null)[][]
  /**
   * Mapa de calor: escala por rango de los datos (azul), la de asistencia (cinco tonos fijos) o la desfavorable
   * (naranja, donde más es peor: ausentismo).
   */
  escalaMapa: "RANGO" | "ASISTENCIA" | "DESFAVORABLE" | null
  /**
   * Nivel de cada categoría (alineado con `categorias`), solo cuando la barra es el mismo porcentaje que mide el
   * nivel de la tarjeta (p. ej. eficiencia por sede) y hay umbrales. Cada barra toma el color de su nivel.
   */
  niveles?: (ValorNivel | null)[] | null
  /** Valoración de cada barra («4,1 · Alto»), alineada con `categorias`: los valores son promedios en la escala. */
  valoraciones?: (ValoracionBarra | null)[] | null
  /** Los valores son porcentajes (tarjetas propias agrupadas): se escriben con «%». */
  porcentaje?: boolean
  /** Tope del eje de una línea de notas (nota máxima de la escala del establecimiento). */
  maximo?: number
  /** Texto en lugar del valor de una barra oculta (p. ej. «menos de 5»), alineado con `categorias`. */
  etiquetas?: (string | null)[] | null
}

export interface ItemListaTarjeta {
  texto: string
  detalle: string | null
  fecha: string | null
  ruta: string | null
}

export interface ListaTarjeta {
  total: number
  /** A lo sumo 5; con `total > 5`, «Mostrando 5 de M» y Ampliar. */
  items: ItemListaTarjeta[]
}

export interface Tarjeta {
  codigo: string
  titulo: string
  patron: PatronTarjeta
  ficha: FichaIndicador | null
  ver: VerTarjeta | null
  ampliar: boolean
  engranaje: EngranajeTarjeta | null
  /** «Grupo 7°A» (Responsable de grupo). */
  lineaGrupo: string | null
  estado: EstadoTarjeta
  estadoMensaje: string | null
  estadoAccion: { texto: string; ruta: string } | null
  /** Texto emergente del ⚠ cuando un Período Académico no tiene la posición elegida. */
  avisoPeriodo: string | null
  /** «Escalas distintas: agrupado por tipo». */
  avisoEscalas: boolean
  /** Marca bajo la tarjeta («Plazo distinto del de la entidad territorial»). */
  marca: string | null
  cifras: CifraTarjeta[]
  variacion: VariacionTarjeta | null
  nivel: NivelTarjeta | null
  grafica: GraficaTarjeta | null
  lista: ListaTarjeta | null
}

export interface AccesoDirecto {
  vista: string
  ruta: string
  permiso: string
}

export interface TarjetasInicio {
  calculadoEn: string
  sinResultadosFiltros: boolean
  atencion: Tarjeta[]
  indicadores: Tarjeta[]
  accesosDirectos: AccesoDirecto[] | null
  hayTarjetasNuevas: boolean
}

/** Tarjeta del catálogo aún sin calcular: cada una se pide aparte. */
export interface TarjetaPendiente {
  codigo: string
  titulo: string
  /** Portal del acudiente: la tarjeta es de este estudiante y se calcula con su matrícula. */
  matricula?: number | null
}

/** Un estudiante a cargo del acudiente (portal). */
export interface EstudianteInicio {
  matriculaId: number
  nombre: string
  /** «6°A». */
  gradoGrupo: string
}

export interface ListaTarjetasInicio extends Omit<TarjetasInicio, "atencion" | "indicadores"> {
  atencion: TarjetaPendiente[]
  indicadores: TarjetaPendiente[]
  /**
   * Portal del acudiente: los estudiantes a cargo. Con hasta 3, una zona por estudiante con los `indicadores`; con 4
   * o más, una tarjeta compacta por estudiante (`resumenEstudiante`). `null` en los demás roles.
   */
  estudiantes: EstudianteInicio[] | null
  /** Código de la tarjeta compacta de cada estudiante (4 o más a cargo). */
  resumenEstudiante: string | null
}

/** Panel Ampliar. */
export type OrdenAmpliar = "VALOR" | "NOMBRE" | "URGENCIA"

export type TipoColumna = "TEXTO" | "CANTIDAD" | "PORCENTAJE" | "PROMEDIO" | "FECHA"

/** Tono de la etiqueta de una columna de estado («Pendiente» naranja, «Sin solicitud» gris). */
export type TonoEstado = "warning" | "muted" | "success" | "destructive" | "info"

export interface ColumnaTabla {
  id: string
  rotulo: string
  tipo: TipoColumna
  ayuda?: string | null
  /** Serie de la gráfica a la que corresponde (cuadrito de color y mini barra). */
  serie?: string | null
  /** ESTUDIANTES: la cifra abre la lista de estudiantes (H.1.IND.3); ESTABLECIMIENTO: el nombre abre su ficha (fila con id). */
  enlace?: "ESTUDIANTES" | "ESTABLECIMIENTO" | null
  /** Columna de estado: cada valor se dibuja como etiqueta con su tono (el que no esté, gris). */
  tonos?: Record<string, TonoEstado> | null
}

export type FilaTabla = Record<string, string | number | null>

export interface TablaDatos {
  columnas: ColumnaTabla[]
  filas: FilaTabla[]
  total: FilaTabla | null
}

export interface AmpliarTarjeta {
  tarjeta: Tarjeta
  tabla: TablaDatos
}

/** Personalizar (Reglas 49 y 50). */
export interface TarjetaPersonalizable {
  codigo: string
  titulo: string
  zona: ZonaTarjeta
  fija: boolean
  visible: boolean
  posicion: number | null
  nueva: boolean
}

export interface GuardarPersonalizacion {
  tarjetas: { codigo: string; visible: boolean; posicion: number }[]
  descartadas: string[]
}

/** Configurar indicador (H.1.IND.CNF.*). */
export interface PlazoIndicador {
  rotulo: string
  valor: number
  min: number
  max: number
  editable: boolean
  /** «Lo fija la entidad territorial». */
  nota: string | null
}

export interface ConfiguracionIndicador {
  titulo: string
  modo: ModoConfiguracion
  textoLectura: string | null
  plazo: PlazoIndicador | null
  umbrales: boolean
  umbralMedio: number | null
  umbralAlto: number | null
}

export interface GuardarConfiguracionIndicador {
  plazo: number | null
  umbralMedio: number | null
  umbralAlto: number | null
}

/** Configurar la comparación (H.1.CMP.*). */
export interface ComparacionTarjeta {
  compararCon: CompararCon
  modo: ModoConfiguracion
}

/** Columna derecha (ATE y STE). */
export interface IndicadoresApagados {
  horasEfectivas: boolean
}

export interface CorteIndicadores {
  mesesEntreCortes: number
  diaCorte: number
}

/** Desglose de un indicador (H.1.IND.*). */
export type AgrupacionDesglose =
  | "ESTABLECIMIENTO"
  | "OFERENTE"
  | "SEDE_JORNADA"
  | "JORNADA"
  | "NIVEL_ENSENANZA"
  | "GRADO"
  | "GRUPO"
  /** Una fila por profesional de orientación (H.1.IND.14 y 22). */
  | "PROFESIONAL"
  /** Docente o Coordinador (lista Agrupación del consolidado de la evaluación; H.1.IND.30 y 31). */
  | "TIPO_EVALUADO"

export type MostrarDesglose = "RESULTADO" | "EXCLUIDOS"

export interface FiltroDesglose {
  id: string
  rotulo: string
  opciones: OpcionFiltro[]
}

export interface OpcionesDesglose {
  titulo: string
  corte: string | null
  nivel: "TERRITORIAL" | "ESTABLECIMIENTO"
  descripcion: string | null
  filtros: FiltroDesglose[]
  agruparPor: AgrupacionDesglose[]
  agruparInicial: AgrupacionDesglose | null
  mostrar: boolean
  /** Lista con «Buscar por nombre o documento» (H.1.IND.4). */
  buscar: boolean
  /** Ciclo de solo lectura que mide el desglose («Ciclo 2026 de los establecimientos», H.1.IND.30). */
  ciclo: string | null
  /** Ciclos para elegir (H.1.IND.31); el primero es el vigente. `null` = no se elige. */
  ciclos: OpcionFiltro[] | null
}

export interface ParametrosDesglose {
  filtros: Record<string, number[]>
  agruparPor: AgrupacionDesglose | null
  mostrar: MostrarDesglose
  /** Nombre o documento buscado; solo en los desgloses con `buscar`. */
  texto?: string
  /** Ciclo elegido; solo en los desgloses con `ciclos`. */
  ciclo?: number
  page: number
  pageSize: number
}

export interface Desglose extends TablaDatos {
  totalCount: number
}
