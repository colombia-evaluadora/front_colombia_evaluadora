/**
 * Filas del back (snake_case, docs/inicio/contrato-back.md) y su paso a los tipos de dominio (camelCase).
 * Los mocks (`src/mocks/db/inicio`) arman estas mismas filas.
 */
import type {
  AmpliarTarjeta,
  ComparacionTarjeta,
  CompararCon,
  ConfiguracionIndicador,
  ContextoInicio,
  CorteIndicadores,
  Desglose,
  EstadoTarjeta,
  FiltroDesglose,
  FilaTabla,
  GraficaTarjeta,
  IndicadoresApagados,
  LecturaCifra,
  ListaTarjetasInicio,
  ModoConfiguracion,
  OpcionFiltro,
  OpcionesDesglose,
  PatronTarjeta,
  TablaDatos,
  Tarjeta,
  TarjetaPersonalizable,
  TarjetasInicio,
  TipoColumna,
  TonoEstado,
  TipoGrafica,
  ValoracionBarra,
  ValorNivel,
  ZonaTarjeta,
  AgrupacionDesglose,
  VariacionTarjeta,
} from "@/features/inicio/api/types/inicio"
import { sinTarjetasDePigse } from "@/features/inicio/lib/tarjetas-de-pigse"

type SN = "S" | "N"
const sn = (v: SN | boolean | null | undefined) => v === true || v === "S"

export interface ContextoRow {
  nombre: string
  rol: string
  designaciones: string[] | null
  ambito: string
  entorno_prueba: boolean
  filtros: {
    establecimiento: OpcionFiltro[] | null
    sede: OpcionFiltro[] | null
    jornada: OpcionFiltro[] | null
    nivel_educativo: OpcionFiltro[] | null
    grado_grupo: OpcionFiltro[] | null
  }
  puede_personalizar: boolean
  configuracion_inicio: { indicadores_apagados: ModoConfiguracion; corte: ModoConfiguracion } | null
}

export const toContexto = (r: ContextoRow): ContextoInicio => ({
  nombre: r.nombre,
  rol: r.rol,
  designaciones: r.designaciones ?? [],
  ambito: r.ambito,
  entornoPrueba: r.entorno_prueba,
  filtros: {
    establecimiento: r.filtros.establecimiento,
    sede: r.filtros.sede,
    jornada: r.filtros.jornada,
    nivelEducativo: r.filtros.nivel_educativo,
    gradoGrupo: r.filtros.grado_grupo,
  },
  puedePersonalizar: r.puede_personalizar,
  configuracionInicio: r.configuracion_inicio
    ? { indicadoresApagados: r.configuracion_inicio.indicadores_apagados, corte: r.configuracion_inicio.corte }
    : null,
})

export interface GraficaRow {
  tipo: TipoGrafica
  titulo: string | null
  series: { id: string; nombre: string; tono: number; tipo?: "APROBATORIA" | "NO_APROBATORIA" | null }[]
  categorias: string[]
  columnas: string[] | null
  valores: (number | null)[][]
  escala_mapa: "RANGO" | "ASISTENCIA" | "DESFAVORABLE" | null
  niveles?: (ValorNivel | null)[] | null
  valoraciones?: (ValoracionBarra | null)[] | null
  porcentaje?: boolean
  maximo?: number | null
  etiquetas?: (string | null)[] | null
}

export interface ListaRowItem {
  texto: string
  detalle: string | null
  fecha: string | null
  ruta: string | null
}

interface VariacionRow {
  valor: number | null
  porcentaje: number | null
  mostrar_como: "CANTIDAD" | "PORCENTAJE" | "AMBOS"
  lectura: LecturaCifra
  base: CompararCon
  texto: string
}

export interface TarjetaRow {
  codigo: string
  /** En una tarjeta propia de la Bitácora, el código de la base que la completa. */
  calculo?: string | null
  titulo: string
  patron: PatronTarjeta
  ficha: { que_mide: string; como_se_lee: string; como_se_calcula: string } | null
  ver: { ruta: string; destino: string; filtros: Record<string, unknown> | null } | null
  ampliar: boolean
  engranaje: { tipo: "INDICADOR" | "COMPARACION"; modo: ModoConfiguracion } | null
  linea_grupo: string | null
  estado: EstadoTarjeta
  estado_mensaje: string | null
  estado_accion: { texto: string; ruta: string } | null
  aviso_periodo: string | null
  aviso_escalas: boolean
  marca: string | null
  cifras: {
    valor: number | null
    unidad: "PORCENTAJE" | "CANTIDAD" | "RANGO" | "DIAS" | "PROMEDIO"
    texto: string | null
    estilo: "GRANDE" | "ANILLO"
    mensaje: string | null
    variacion?: VariacionRow | null
  }[]
  variacion: VariacionRow | null
  nivel: {
    rotulo: string
    valor: ValorNivel
    lectura: LecturaCifra
    texto_lectura: string
    umbral_medio: number
    umbral_alto: number
  } | null
  grafica: GraficaRow | null
  lista: { total: number; items: ListaRowItem[] } | null
}

const toVariacion = (v: VariacionRow): VariacionTarjeta => ({
  valor: v.valor,
  porcentaje: v.porcentaje,
  mostrarComo: v.mostrar_como,
  lectura: v.lectura,
  base: v.base,
  texto: v.texto,
})

const toGrafica = (g: GraficaRow): GraficaTarjeta => ({
  tipo: g.tipo,
  titulo: g.titulo,
  series: g.series,
  categorias: g.categorias,
  columnas: g.columnas,
  valores: g.valores,
  escalaMapa: g.escala_mapa,
  niveles: g.niveles ?? null,
  ...(g.valoraciones ? { valoraciones: g.valoraciones } : {}),
  ...(g.porcentaje ? { porcentaje: true } : {}),
  ...(g.maximo != null ? { maximo: g.maximo } : {}),
  ...(g.etiquetas?.some(Boolean) ? { etiquetas: g.etiquetas } : {}),
})

export const toTarjeta = (r: TarjetaRow): Tarjeta => ({
  codigo: r.codigo,
  titulo: r.titulo,
  patron: r.patron,
  ficha: r.ficha
    ? { queMide: r.ficha.que_mide, comoSeLee: r.ficha.como_se_lee, comoSeCalcula: r.ficha.como_se_calcula }
    : null,
  ver: r.ver ? { ruta: r.ver.ruta, destino: r.ver.destino, filtros: r.ver.filtros ?? {} } : null,
  ampliar: r.ampliar,
  engranaje: r.engranaje,
  lineaGrupo: r.linea_grupo,
  estado: r.estado,
  estadoMensaje: r.estado_mensaje,
  estadoAccion: r.estado_accion,
  avisoPeriodo: r.aviso_periodo,
  avisoEscalas: r.aviso_escalas,
  marca: r.marca,
  cifras: r.cifras.map(({ variacion, ...c }) => (variacion ? { ...c, variacion: toVariacion(variacion) } : c)),
  variacion: r.variacion ? toVariacion(r.variacion) : null,
  nivel: r.nivel
    ? {
        rotulo: r.nivel.rotulo,
        valor: r.nivel.valor,
        lectura: r.nivel.lectura,
        textoLectura: r.nivel.texto_lectura,
        umbralMedio: r.nivel.umbral_medio,
        umbralAlto: r.nivel.umbral_alto,
      }
    : null,
  grafica: r.grafica ? toGrafica(r.grafica) : null,
  lista: r.lista,
})

export interface TarjetasRow {
  calculado_en: string
  sin_resultados_filtros: boolean
  atencion: TarjetaRow[]
  indicadores: TarjetaRow[]
  accesos_directos: { vista: string; ruta: string; permiso: string }[] | null
  hay_tarjetas_nuevas: boolean
}

export interface ListaTarjetasRow extends Omit<TarjetasRow, "atencion" | "indicadores"> {
  atencion: { codigo: string; titulo: string }[]
  indicadores: { codigo: string; titulo: string }[]
  /** Solo el portal del acudiente. */
  estudiantes?: { matricula_id: number; nombre: string; grado_grupo: string | null }[] | null
  resumen_estudiante?: string | null
}

export const toListaTarjetas = (r: ListaTarjetasRow): ListaTarjetasInicio => ({
  calculadoEn: r.calculado_en,
  sinResultadosFiltros: r.sin_resultados_filtros,
  atencion: sinTarjetasDePigse(r.atencion),
  indicadores: sinTarjetasDePigse(r.indicadores),
  accesosDirectos: r.accesos_directos,
  hayTarjetasNuevas: r.hay_tarjetas_nuevas,
  estudiantes:
    r.estudiantes?.map((e) => ({ matriculaId: e.matricula_id, nombre: e.nombre, gradoGrupo: e.grado_grupo ?? "" })) ?? null,
  resumenEstudiante: r.resumen_estudiante ?? null,
})

export interface TarjetaCalculoRow {
  tarjeta: TarjetaRow
}

export const toTarjetas = (r: TarjetasRow): TarjetasInicio => ({
  calculadoEn: r.calculado_en,
  sinResultadosFiltros: r.sin_resultados_filtros,
  atencion: sinTarjetasDePigse(r.atencion).map(toTarjeta),
  indicadores: sinTarjetasDePigse(r.indicadores).map(toTarjeta),
  accesosDirectos: r.accesos_directos,
  hayTarjetasNuevas: r.hay_tarjetas_nuevas,
})

export interface TablaRow {
  columnas: {
    id: string
    rotulo: string
    tipo: TipoColumna
    ayuda?: string | null
    serie?: string | null
    enlace?: "ESTUDIANTES" | "ESTABLECIMIENTO" | null
    tonos?: Record<string, TonoEstado> | null
  }[]
  filas: FilaTabla[]
  total: FilaTabla | null
}

const toTabla = (t: TablaRow): TablaDatos => ({ columnas: t.columnas, filas: t.filas, total: t.total })

export interface AmpliarRow {
  tarjeta: TarjetaRow
  tabla: TablaRow
}

export const toAmpliar = (r: AmpliarRow): AmpliarTarjeta => ({ tarjeta: toTarjeta(r.tarjeta), tabla: toTabla(r.tabla) })

export interface PersonalizableRow {
  codigo: string
  titulo: string
  zona: ZonaTarjeta
  fija: boolean
  visible: boolean
  posicion: number | null
  nueva: boolean
}

export const toPersonalizable = (r: PersonalizableRow): TarjetaPersonalizable => ({ ...r })

export interface ConfiguracionIndicadorRow {
  titulo: string
  modo: ModoConfiguracion
  texto_lectura: string | null
  plazo: { rotulo: string; valor: number; min: number; max: number; editable: boolean; nota: string | null } | null
  umbrales: boolean
  umbral_medio: number | null
  umbral_alto: number | null
}

export const toConfiguracionIndicador = (r: ConfiguracionIndicadorRow): ConfiguracionIndicador => ({
  titulo: r.titulo,
  modo: r.modo,
  textoLectura: r.texto_lectura,
  plazo: r.plazo,
  umbrales: r.umbrales,
  umbralMedio: r.umbral_medio,
  umbralAlto: r.umbral_alto,
})

export interface ComparacionRow {
  comparar_con: CompararCon
  modo: ModoConfiguracion
}

export const toComparacion = (r: ComparacionRow): ComparacionTarjeta => ({ compararCon: r.comparar_con, modo: r.modo })

export interface IndicadoresApagadosRow {
  horas_efectivas: SN
}

export const toIndicadoresApagados = (r: IndicadoresApagadosRow): IndicadoresApagados => ({
  horasEfectivas: sn(r.horas_efectivas),
})

export interface CorteRow {
  meses_entre_cortes: number
  dia_corte: number
}

export const toCorte = (r: CorteRow): CorteIndicadores => ({ mesesEntreCortes: r.meses_entre_cortes, diaCorte: r.dia_corte })

export interface OpcionesDesgloseRow {
  titulo: string
  corte: string | null
  nivel: "TERRITORIAL" | "ESTABLECIMIENTO"
  /** Línea bajo el título («14 estudiantes · hoy»); opcional. */
  descripcion?: string | null
  filtros: FiltroDesglose[]
  agrupar_por: AgrupacionDesglose[]
  agrupar_inicial: AgrupacionDesglose | null
  mostrar: boolean
  buscar?: boolean
  ciclo?: string | null
  ciclos?: { id: number; nombre: string }[] | null
}

export const toOpcionesDesglose = (r: OpcionesDesgloseRow): OpcionesDesglose => ({
  titulo: r.titulo,
  corte: r.corte,
  nivel: r.nivel,
  descripcion: r.descripcion ?? null,
  filtros: r.filtros,
  agruparPor: r.agrupar_por,
  agruparInicial: r.agrupar_inicial,
  mostrar: r.mostrar,
  buscar: r.buscar ?? false,
  ciclo: r.ciclo ?? null,
  ciclos: r.ciclos?.length ? r.ciclos : null,
})

export interface DesgloseRow extends TablaRow {
  total_count: number
}

export const toDesglose = (r: DesgloseRow): Desglose => ({ ...toTabla(r), totalCount: r.total_count })
