/**
 * Estado en memoria del Inicio (docs/inicio/contrato-back.md). Por ahora un solo rol, el del piloto
 * (Administrador del establecimiento, Fase 1); los demás roles se suman en la Fase 3.
 */
import type {
  ConfiguracionIndicadorRow,
  CorteRow,
  DesgloseRow,
  OpcionesDesgloseRow,
  TablaRow,
  TarjetaRow,
} from "@/features/inicio/api/rows"
import type { AgrupacionDesglose, CompararCon, OrdenAmpliar, ValorNivel } from "@/features/inicio/api/types/inicio"
import { rolActivo } from "@/mocks/db/inicio/roles"
import { tablaAmpliarPropia } from "@/mocks/db/inicio/ampliar-propio"
import { desglosePrototipo, opcionesDesglosePrototipo } from "@/mocks/db/inicio/desgloses"
import { nivelesDeBarras } from "@/mocks/db/inicio/helpers"
import { textosDelPrototipo } from "@/mocks/db/inicio/textos-prototipo"
import type { RolInicioMock } from "@/mocks/db/inicio/tipos"

export const LISTAS_INICIO: Record<string, [valor: string, nombre: string][]> = {
  PERIODO_INICIO: [
    ["VIGENTE", "Vigente"],
    ["ACUMULADO", "Acumulado"],
    ["PE1", "Primer período"],
    ["PE2", "Segundo período"],
    ["PE3", "Tercer período"],
    ["PE4", "Cuarto período"],
  ],
  ORDEN_AMPLIAR: [
    ["VALOR", "Valor"],
    ["NOMBRE", "Nombre"],
    ["URGENCIA", "Urgencia"],
  ],
  AGRUPACION_DESGLOSE: [
    ["ESTABLECIMIENTO", "Establecimiento"],
    ["OFERENTE", "Oferente"],
    ["SEDE_JORNADA", "Sede y Jornada"],
    ["JORNADA", "Jornada"],
    ["NIVEL_ENSENANZA", "Nivel de enseñanza"],
    ["GRADO", "Grado"],
    ["GRUPO", "Grupo"],
    ["PROFESIONAL", "Profesional de orientación"],
    ["TIPO_EVALUADO", "Tipo de evaluado"],
  ],
  MOSTRAR_DESGLOSE: [
    ["RESULTADO", "Resultado"],
    ["EXCLUIDOS", "Excluidos y sus motivos"],
  ],
  COMPARAR_CON: [
    ["PE_ANTERIOR", "Período de evaluación anterior"],
    ["PA_ANTERIOR", "Período académico anterior"],
    ["MES_ANTERIOR", "Mes anterior"],
    ["ANIO_ANTERIOR", "Año anterior"],
  ],
}

/** Estado del mock por rol: cada Inicio tiene su catálogo y su preferencia (por persona y por rol, Regla 49). */
const porCodigo = (rol: RolInicioMock) => new Map<string, TarjetaRow>([...rol.atencion, ...rol.indicadores].map((t) => [t.codigo, t]))

export function tarjetaPorCodigo(codigo: string) {
  return porCodigo(rolActivo()).get(codigo)
}

/** Preferencia Personalizar de la persona en un rol. */
interface Preferencia {
  orden: string[]
  ocultas: Set<string>
  /** Posición recordada de las quitadas, para devolverlas ahí al agregarlas. */
  posicionQuitada: Map<string, number>
  /** Nuevas descartadas o ya vistas al personalizar (Regla 50). */
  vistas: Set<string>
}

function preferenciaInicial(rol: RolInicioMock): Preferencia {
  return {
    orden: [...rol.atencion, ...rol.indicadores].map((t) => t.codigo),
    ocultas: new Set(rol.nuevas ?? []),
    posicionQuitada: new Map(),
    vistas: new Set(),
  }
}

const preferencias = new Map<string, Preferencia>()

function preferencia(rol = rolActivo()) {
  let p = preferencias.get(rol.clave)
  if (!p) {
    p = preferenciaInicial(rol)
    preferencias.set(rol.clave, p)
  }
  return p
}

/** Estado de arranque del mock (para las pruebas). */
export function reiniciarPreferencia() {
  preferencias.clear()
}

/** Personalizar › Restablecer: todo el catálogo visible, en su orden de origen; ya no hay nuevas por anunciar. */
export function restablecerPreferencia() {
  const rol = rolActivo()
  const p = preferenciaInicial(rol)
  p.vistas = new Set(rol.nuevas ?? [])
  p.ocultas = new Set()
  preferencias.set(rol.clave, p)
}

export function esNueva(codigo: string) {
  return (rolActivo().nuevas ?? []).includes(codigo) && !preferencia().vistas.has(codigo)
}

export function tarjetasVisibles() {
  const rol = rolActivo()
  const p = preferencia(rol)
  const mapa = porCodigo(rol)
  const visibles = p.orden.filter((c) => !p.ocultas.has(c)).map((c) => mapa.get(c)!)
  return {
    atencion: visibles.filter((t) => rol.atencion.includes(t)),
    indicadores: visibles.filter((t) => rol.indicadores.includes(t)),
  }
}

export function guardarPreferencia(tarjetas: { CODIGO: string; VISIBLE: "S" | "N"; POSICION: number }[], descartadas: string[]) {
  const rol = rolActivo()
  const p = preferencia(rol)
  const ordenadas = [...tarjetas].sort((a, b) => a.POSICION - b.POSICION)
  const fijas = new Set(rol.atencion.map((t) => t.codigo))
  for (const t of ordenadas) {
    const estaba = !p.ocultas.has(t.CODIGO)
    if (t.VISIBLE === "N" && !fijas.has(t.CODIGO)) {
      if (estaba) p.posicionQuitada.set(t.CODIGO, p.orden.indexOf(t.CODIGO))
      p.ocultas.add(t.CODIGO)
    } else {
      p.ocultas.delete(t.CODIGO)
    }
    p.vistas.add(t.CODIGO)
  }
  for (const codigo of descartadas) p.vistas.add(codigo)
  const enviados = new Set(ordenadas.map((t) => t.CODIGO))
  p.orden = [...ordenadas.map((t) => t.CODIGO), ...p.orden.filter((c) => !enviados.has(c))]
}

export function catalogoPersonalizable() {
  const rol = rolActivo()
  const p = preferencia(rol)
  const mapa = porCodigo(rol)
  const fijas = new Set(rol.atencion.map((t) => t.codigo))
  return p.orden.map((codigo, i) => {
    const t = mapa.get(codigo)!
    const visible = !p.ocultas.has(codigo)
    const quitada = p.posicionQuitada.get(codigo)
    return {
      codigo,
      titulo: t.titulo,
      zona: fijas.has(codigo) ? ("ATENCION" as const) : ("INDICADORES" as const),
      fija: fijas.has(codigo),
      visible,
      // Posición 1-based en el Inicio; la de una quitada es la que tenía al quitarla.
      posicion: visible ? i + 1 : quitada == null ? null : quitada + 1,
      nueva: esNueva(codigo),
    }
  })
}

export function hayTarjetasNuevas() {
  return (rolActivo().nuevas ?? []).some(esNueva)
}

/**
 * Plazo de los indicadores con plazo propio (Regla 84): lo fija el Administrador territorial; los roles del
 * establecimiento lo ven inactivo con «Lo fija la entidad territorial».
 */
export const plazosDb: Record<string, { rotulo: string; valor: number; min: number; max: number }> = {
  GE_RIESGO_EXTRAEDAD: { rotulo: "Plazo de referencia para intervenir (días hábiles)", valor: 5, min: 1, max: 60 },
  GE_ALERTAS_EXTRAEDAD: { rotulo: "Plazo para valorar la alerta (días hábiles)", valor: 5, min: 1, max: 60 },
  GE_HISTORIAS_ESCOLARES: { rotulo: "Días hábiles sin actualizar la historia escolar", valor: 60, min: 10, max: 180 },
  GE_APOYOS_AJUSTES: { rotulo: "Plazo para registrar el seguimiento (días hábiles)", valor: 10, min: 1, max: 60 },
  GA_REGISTRO_ASISTENCIA: { rotulo: "Plazo para registrar la asistencia (días hábiles)", valor: 2, min: 1, max: 10 },
}

/** Umbrales guardados: los territoriales y los del establecimiento son distintos. */
export const umbralesDb = new Map<string, { medio: number | null; alto: number | null }>()
const claveUmbral = (codigo: string) => `${rolActivo().nivelDesglose ?? "ESTABLECIMIENTO"}:${codigo}`

export function guardarUmbrales(codigo: string, medio: number | null, alto: number | null) {
  umbralesDb.set(claveUmbral(codigo), { medio, alto })
}

/** Texto de lectura del engranaje (H.1.IND.CNF.1*): distinto del de la tarjeta. */
function lecturaConfig(codigo: string, lectura: string | undefined): string {
  if (codigo.startsWith("GA_RENDIMIENTO")) return "Alto = mejor rendimiento"
  if (codigo.startsWith("CO_DESERCION")) return "Alto = más deserción"
  if (codigo.startsWith("CO_OCUPACION") || codigo === "CO_CUPOS_RESERVAS") return "Alto = más cupos ocupados; no es bueno ni malo"
  if (codigo.startsWith("GE_CONVIVENCIA")) return "Alto = más estudiantes involucrados"
  if (lectura === "MAYOR_MEJOR") return "Alto = mejor cumplimiento oportuno"
  if (lectura === "MAYOR_PEOR") return "Alto = peor"
  return "Alto = más; no es bueno ni malo"
}

export function configuracionIndicador(codigo: string): ConfiguracionIndicadorRow | null {
  const rol = rolActivo()
  const t = porCodigo(rol).get(codigo)
  if (!t || t.engranaje?.tipo !== "INDICADOR") return null
  const plazo = plazosDb[codigo]
  const guardado = umbralesDb.get(claveUmbral(codigo))
  const editaPlazo = t.engranaje.modo === "EDITAR" && Boolean(rol.editaPlazos)
  return {
    titulo: t.titulo,
    modo: t.engranaje.modo,
    texto_lectura: lecturaConfig(codigo, t.nivel?.lectura),
    plazo: plazo
      ? { ...plazo, editable: editaPlazo, nota: rol.editaPlazos ? null : "Lo fija la entidad territorial" }
      : null,
    umbrales: t.nivel != null || guardado != null,
    umbral_medio: guardado ? guardado.medio : (t.nivel?.umbral_medio ?? null),
    umbral_alto: guardado ? guardado.alto : (t.nivel?.umbral_alto ?? null),
  }
}

/** La tarjeta con los umbrales guardados aplicados: sin umbrales, sin nivel (Regla 47). */
export function conUmbrales(t: TarjetaRow): TarjetaRow {
  const guardado = umbralesDb.get(claveUmbral(t.codigo))
  if (!guardado || !t.nivel) return t
  if (guardado.medio == null || guardado.alto == null) {
    return { ...t, nivel: null, grafica: t.grafica ? { ...t.grafica, niveles: null } : null }
  }
  // El nivel es el tramo de la cifra; la lectura (mejor o peor) solo cambia el color, que lo pone el front.
  const cifra = t.cifras[0]?.valor ?? 0
  const valor: ValorNivel = cifra >= guardado.alto ? "ALTO" : cifra >= guardado.medio ? "MEDIO" : "BAJO"
  const conNivel = { ...t, nivel: { ...t.nivel, valor, umbral_medio: guardado.medio, umbral_alto: guardado.alto } }
  // El nivel de cada barra también sale de los umbrales nuevos.
  return conNivel.grafica ? { ...conNivel, grafica: { ...conNivel.grafica, niveles: nivelesDeBarras(conNivel) } } : conNivel
}

export const comparacionDb = new Map<string, CompararCon>()
export const indicadoresApagadosDb = { horas_efectivas: "N" as "S" | "N" }
export const corteDb: CorteRow = { meses_entre_cortes: 1, dia_corte: 1 }

/** Tabla del panel Ampliar a partir de la gráfica o la lista de la tarjeta. */
export function tablaAmpliar(t: TarjetaRow, orden: OrdenAmpliar, desc: boolean): { tarjeta: TarjetaRow; tabla: TablaRow } {
  // Tablas con columnas propias (qué falta en cada establecimiento, avances reservados).
  const propia = tablaAmpliarPropia(t, orden, desc, rolActivo().nivelDesglose === "TERRITORIAL")
  if (propia) return { tarjeta: t, tabla: propia }
  const tcols = textosDelPrototipo(t.titulo)?.tcols ?? []
  if (t.lista) {
    return {
      tarjeta: t,
      tabla: {
        columnas: [
          { id: "texto", rotulo: tcols[0] ?? "Elemento", tipo: "TEXTO" },
          { id: "detalle", rotulo: tcols[1] ?? "Fecha", tipo: "TEXTO" },
        ],
        filas: [...t.lista.items]
          .sort((a, b) => (orden === "NOMBRE" ? a.texto.localeCompare(b.texto) : (a.fecha ?? "").localeCompare(b.fecha ?? "")))
          .map((i) => ({ texto: i.texto, detalle: i.detalle })),
        total: null,
      },
    }
  }
  const g = t.grafica
  if (!g) return { tarjeta: t, tabla: { columnas: [], filas: [], total: null } }
  const mapa = g.tipo === "MAPA_CALOR"
  const tendencia = g.tipo === "LINEA" || g.tipo === "AREA"
  const porcentaje = t.cifras[0]?.unidad === "PORCENTAJE" && (mapa || tendencia || g.series.length === 1)
  const tipoValor = porcentaje ? ("PORCENTAJE" as const) : ("CANTIDAD" as const)
  const series = mapa
    ? (g.columnas ?? []).map((nombre, i) => ({ id: `c${i}`, nombre }))
    : g.series.map((s) => ({ id: s.id, nombre: s.nombre }))
  const filas = g.categorias.map((nombre, i) => {
    const valores = g.valores[i] ?? []
    const fila: Record<string, string | number | null> = { nombre }
    series.forEach((s, j) => (fila[s.id] = valores[j] ?? null))
    const suma = valores.reduce<number>((acc, v) => acc + (v ?? 0), 0)
    fila.total = mapa ? Math.round((suma / Math.max(1, valores.length)) * 10) / 10 : suma
    return fila
  })
  // En una tendencia, «Nombre» es el orden del tiempo (el de las categorías).
  const posicion = new Map(g.categorias.map((c, i) => [c, i]))
  filas.sort((a, b) => {
    const r =
      orden === "NOMBRE"
        ? tendencia
          ? posicion.get(String(a.nombre))! - posicion.get(String(b.nombre))!
          : String(a.nombre).localeCompare(String(b.nombre))
        : Number(b.total) - Number(a.total)
    return desc ? -r : r
  })
  const sumable = !mapa && !tendencia && !porcentaje
  const total: Record<string, string | number | null> | null = sumable
    ? { nombre: rolActivo().nivelDesglose === "TERRITORIAL" && tcols[0] === "Establecimiento" ? "Total entidad" : "Total" }
    : null
  if (total) {
    for (const s of [...series, { id: "total" }]) total[s.id] = filas.reduce((acc, f) => acc + Number(f[s.id] ?? 0), 0)
  }
  // Una sola serie que cuenta: cada fila con su parte del total (H.1.ATE.1h).
  const conPctTotal = sumable && series.length === 1
  if (conPctTotal && total) {
    const suma = Number(total[series[0].id] ?? 0)
    for (const f of filas) f.pct_total = suma > 0 ? Math.round((Number(f[series[0].id] ?? 0) / suma) * 1000) / 10 : null
    total.pct_total = suma > 0 ? 100 : null
  }
  return {
    tarjeta: t,
    tabla: {
      columnas: [
        { id: "nombre", rotulo: tcols[0] ?? "Nombre", tipo: "TEXTO" },
        ...series.map((s) => ({ id: s.id, rotulo: s.nombre, tipo: tipoValor, serie: mapa ? null : s.id })),
        // Una sola serie no necesita columna de total; el mapa lleva el promedio de la fila.
        ...(mapa || series.length > 1 ? [{ id: "total", rotulo: mapa ? "Promedio" : "Total", tipo: tipoValor }] : []),
        ...(conPctTotal ? [{ id: "pct_total", rotulo: "% del total", tipo: "PORCENTAJE" as const }] : []),
      ],
      filas,
      total,
    },
  }
}

/** Desglose del establecimiento (H.1.IND.2): agrupado por Sede y Jornada, con las columnas del indicador. */
const GRUPOS_DESGLOSE: Record<AgrupacionDesglose, string[]> = {
  ESTABLECIMIENTO: ["IE Central", "IE Sur", "IE San José", "IE Los Pinos", "IE Norte", "IE La Esperanza", "IE El Prado", "IE Villa Nueva", "IE San Rafael", "IE Mirador"],
  OFERENTE: ["Colegio Nuevo Horizonte", "Fundación Educativa Caribe", "Instituto San Judas"],
  SEDE_JORNADA: ["Sede Principal · Mañana", "Sede Principal · Tarde", "Sede Norte · Tarde"],
  JORNADA: ["Mañana", "Tarde", "Sabatina"],
  NIVEL_ENSENANZA: ["Preescolar", "Básica primaria", "Básica secundaria", "Media"],
  GRADO: ["6°", "7°", "8°", "9°", "10°", "11°"],
  GRUPO: ["6°A", "6°B", "7°A", "7°B", "8°A"],
  PROFESIONAL: ["Laura Ortiz", "Andrea Pardo", "Diana Torres"],
  TIPO_EVALUADO: ["Docente", "Coordinador"],
}

/** Indicadores de matrícula contratada: se agrupan y filtran por Oferente en lugar de Establecimiento. */
const POR_OFERENTE = new Set(["CO_CUPO_INGRESO", "CO_CONCORDANCIA", "CO_CUPOS_VERIFICADOS", "CO_MATRICULA_DUPLICADA"])
/** Desgloses sin agrupación (H.1.IND.12, 14, 20 y 22): miden Sedes y funcionarios. */
const SIN_AGRUPAR = new Set(["GE_CONDICION_ORIENTACION", "GE_ESTUDIANTES_POR_PROFESIONAL"])
/** Con «Mostrar: Excluidos y sus motivos»: Cupo contratado (solo territorial) y Alternativas educativas. */
const CON_EXCLUIDOS = new Set(["CO_CUPO_INGRESO", "GE_ALTERNATIVAS", "GE_PIAR_ELABORADOS", "GE_APOYOS_AJUSTES"])

const opcionesDe = (dimension: AgrupacionDesglose) =>
  GRUPOS_DESGLOSE[dimension].map((nombre, i) => ({ id: i + 1, nombre }))

/**
 * Opciones del desglose según el nivel del rol (Guía, Sección 24): territorial, por Establecimiento (u Oferente),
 * Jornada, Nivel de enseñanza, Grado o Grupo; del establecimiento, por Sede y Jornada, Nivel de enseñanza, Grado
 * o Grupo. Cada rol ve solo lo suyo.
 */
export function opcionesDesglose(codigo: string): OpcionesDesgloseRow | null {
  const rol = rolActivo()
  const t = porCodigo(rol).get(codigo)
  if (!t) return null
  const territorial = rol.nivelDesglose === "TERRITORIAL"
  // Los indicadores con pantalla en el prototipo llevan sus columnas y cifras (desgloses.ts).
  const delPrototipo = opcionesDesglosePrototipo(codigo, t.titulo, territorial)
  if (delPrototipo) return delPrototipo
  const primera: AgrupacionDesglose = territorial ? (POR_OFERENTE.has(codigo) ? "OFERENTE" : "ESTABLECIMIENTO") : "SEDE_JORNADA"
  const rotuloPrimera = territorial ? (POR_OFERENTE.has(codigo) ? "Oferente" : "Establecimiento") : "Sede y Jornada"
  const sinAgrupar = SIN_AGRUPAR.has(codigo)
  const dimensiones: AgrupacionDesglose[] = territorial
    ? [primera, "JORNADA", "NIVEL_ENSENANZA", "GRADO", "GRUPO"]
    : ["SEDE_JORNADA", "NIVEL_ENSENANZA", "GRADO", "GRUPO"]
  return {
    titulo: t.titulo,
    corte: "2027-04-30",
    nivel: territorial ? "TERRITORIAL" : "ESTABLECIMIENTO",
    filtros: sinAgrupar
      ? []
      : [
          { id: primera, rotulo: rotuloPrimera, opciones: opcionesDe(primera) },
          ...(territorial ? [{ id: "JORNADA", rotulo: "Jornada", opciones: opcionesDe("JORNADA") }] : []),
          { id: "NIVEL_ENSENANZA", rotulo: "Nivel de enseñanza", opciones: opcionesDe("NIVEL_ENSENANZA") },
          { id: "GRADO", rotulo: "Grado", opciones: opcionesDe("GRADO") },
        ],
    agrupar_por: sinAgrupar ? [] : dimensiones,
    agrupar_inicial: sinAgrupar ? null : primera,
    mostrar: CON_EXCLUIDOS.has(codigo) && (codigo !== "CO_CUPO_INGRESO" || territorial),
  }
}

export function desglose(
  codigo: string,
  agruparPor: AgrupacionDesglose | null,
  mostrar: "RESULTADO" | "EXCLUIDOS",
  filtros: Record<string, number[]> = {},
  texto = "",
  ciclo?: number,
): DesgloseRow {
  const delPrototipo = desglosePrototipo(codigo, rolActivo().nivelDesglose === "TERRITORIAL", agruparPor, mostrar, filtros, texto, ciclo)
  if (delPrototipo) return delPrototipo
  const dimension = agruparPor ?? (rolActivo().nivelDesglose === "TERRITORIAL" ? "ESTABLECIMIENTO" : "SEDE_JORNADA")
  // Un filtro de la misma dimensión que la agrupación deja solo esas filas (los ids son la posición + 1).
  const elegidos = filtros[dimension] ?? []
  // La primera columna lleva el nombre de la agrupación elegida («Sede y Jornada», «Grado»…).
  const rotuloGrupo = LISTAS_INICIO.AGRUPACION_DESGLOSE.find(([v]) => v === dimension)?.[1] ?? "Agrupación"
  const grupos = GRUPOS_DESGLOSE[dimension].filter((_, i) => elegidos.length === 0 || elegidos.includes(i + 1))
  if (mostrar === "EXCLUIDOS") {
    const filas = grupos.map((grupo, i) => ({ grupo, retirado: (i % 2) + 1, cancelada: i % 3, total: (i % 2) + 1 + (i % 3) }))
    return {
      columnas: [
        { id: "grupo", rotulo: rotuloGrupo, tipo: "TEXTO" },
        { id: "retirado", rotulo: "Estudiante retirado", tipo: "CANTIDAD" },
        { id: "cancelada", rotulo: "Alternativa cancelada", tipo: "CANTIDAD" },
        { id: "total", rotulo: "Total", tipo: "CANTIDAD" },
      ],
      filas,
      total: {
        grupo: "Total",
        retirado: filas.reduce((a, f) => a + f.retirado, 0),
        cancelada: filas.reduce((a, f) => a + f.cancelada, 0),
        total: filas.reduce((a, f) => a + f.total, 0),
      },
      total_count: filas.length,
    }
  }
  const filas = grupos.map((grupo, i) => {
    const total = 30 + ((i * 17 + codigo.length) % 40)
    const aTiempo = Math.round(total * 0.5)
    const tarde = Math.round(total * 0.2)
    const sinCumplir = Math.round(total * 0.15)
    const pendientes = total - aTiempo - tarde - sinCumplir
    const exigibles = total - pendientes
    return {
      clave: i + 1,
      grupo,
      total,
      a_tiempo: aTiempo,
      tarde,
      sin_cumplir: sinCumplir,
      pendientes,
      exigibles,
      resultado: Math.round(((aTiempo + tarde) / exigibles) * 1000) / 10,
      resultado_a_tiempo: Math.round((aTiempo / exigibles) * 1000) / 10,
    }
  })
  const suma = (k: keyof (typeof filas)[number]) => filas.reduce((a, f) => a + Number(f[k]), 0)
  const exigibles = suma("exigibles")
  return {
    columnas: [
      { id: "grupo", rotulo: rotuloGrupo, tipo: "TEXTO" },
      { id: "total", rotulo: "Total", tipo: "CANTIDAD" },
      { id: "a_tiempo", rotulo: "A tiempo", tipo: "CANTIDAD" },
      { id: "tarde", rotulo: "Tarde", tipo: "CANTIDAD" },
      { id: "sin_cumplir", rotulo: "Sin cumplir con plazo vencido", ayuda: "Con el plazo ya vencido", tipo: "CANTIDAD" },
      { id: "pendientes", rotulo: "Pendientes", ayuda: "Plazo sin vencer", tipo: "CANTIDAD" },
      { id: "exigibles", rotulo: "Exigibles", tipo: "CANTIDAD" },
      { id: "resultado", rotulo: "Resultado", tipo: "PORCENTAJE" },
      { id: "resultado_a_tiempo", rotulo: "Resultado a tiempo", tipo: "PORCENTAJE" },
    ],
    filas,
    total: {
      grupo: "Total",
      total: suma("total"),
      a_tiempo: suma("a_tiempo"),
      tarde: suma("tarde"),
      sin_cumplir: suma("sin_cumplir"),
      pendientes: suma("pendientes"),
      exigibles,
      resultado: Math.round(((suma("a_tiempo") + suma("tarde")) / exigibles) * 1000) / 10,
      resultado_a_tiempo: Math.round((suma("a_tiempo") / exigibles) * 1000) / 10,
    },
    total_count: filas.length,
  }
}
