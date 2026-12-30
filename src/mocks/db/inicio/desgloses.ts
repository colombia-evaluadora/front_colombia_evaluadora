/**
 * Desgloses del Inicio en el mock (H.1.IND.*; Guía, Sección 24): cada indicador con las columnas y las cifras de su
 * pantalla del prototipo (`desgloses-prototipo.ts`), la del nivel territorial o la del establecimiento según el rol.
 * En la agrupación inicial se ven las filas del prototipo; en las demás, sus totales repartidos entre los grupos.
 */
import type { DesgloseRow, OpcionesDesgloseRow, TablaRow } from "@/features/inicio/api/rows"
import type { AgrupacionDesglose, FilaTabla, TonoEstado } from "@/features/inicio/api/types/inicio"
import { DESGLOSES_POR_PROFESIONAL, desglosePorProfesional, opcionesPorProfesional } from "@/mocks/db/inicio/desglose-profesionales"
import { DESGLOSES_PROTOTIPO, type TablaPrototipo } from "@/mocks/db/inicio/desgloses-prototipo"

/** Pantallas del prototipo de cada indicador: territorial, del establecimiento y sus excluidos. */
interface PantallasIndicador {
  territorial?: string
  establecimiento?: string
  excluidosTerritorial?: string
  excluidosEstablecimiento?: string
}

const PANTALLAS: Record<string, PantallasIndicador> = {
  CO_CUPO_INGRESO: { territorial: "IND.1", excluidosTerritorial: "IND.1c" },
  GE_RIESGO_EXTRAEDAD: { territorial: "IND.1b", establecimiento: "IND.2" },
  CO_MATRICULA_DUPLICADA: { territorial: "IND.4" },
  CO_CONCORDANCIA: { territorial: "IND.5" },
  CO_CUPOS_VERIFICADOS: { territorial: "IND.6" },
  GE_ALERTAS_EXTRAEDAD: { territorial: "IND.7", establecimiento: "IND.15" },
  GE_ALTERNATIVAS: { territorial: "IND.8", establecimiento: "IND.16", excluidosTerritorial: "IND.8a", excluidosEstablecimiento: "IND.16a" },
  GE_HISTORIAS_ESCOLARES: { territorial: "IND.9", establecimiento: "IND.17" },
  GE_PIAR_ELABORADOS: { territorial: "IND.10", establecimiento: "IND.18", excluidosTerritorial: "IND.10a", excluidosEstablecimiento: "IND.18a" },
  GE_APOYOS_AJUSTES: { territorial: "IND.11", establecimiento: "IND.19", excluidosTerritorial: "IND.11a", excluidosEstablecimiento: "IND.19a" },
  GE_CONDICION_ORIENTACION: { territorial: "IND.12", establecimiento: "IND.20" },
  GE_PLANES_ACOMPANAMIENTO: { territorial: "IND.13", establecimiento: "IND.21" },
  GE_ESTUDIANTES_POR_PROFESIONAL: { territorial: "IND.14", establecimiento: "IND.22" },
  GA_REGISTRO_ASISTENCIA: { territorial: "IND.23", establecimiento: "IND.25" },
  GA_ALERTAS_INASISTENCIA: { territorial: "IND.24", establecimiento: "IND.26" },
  GA_EFICIENCIA_DOCENTE: { territorial: "IND.27" },
  GE_CONVIVENCIA_TIPO: { territorial: "IND.28", establecimiento: "IND.29" },
  ED_AVANCE_EVALUACION: { territorial: "IND.30", establecimiento: "IND.31" },
  ED_AVANCE_RECTORES: { territorial: "IND.32" },
}

/** Nombres de los grupos de cada agrupación cuando no es la del prototipo. */
const GRUPOS: Record<AgrupacionDesglose, string[]> = {
  ESTABLECIMIENTO: ["IE Central", "IE Sur", "IE San José", "IE Los Pinos", "IE Norte"],
  OFERENTE: ["Colegio Nuevo Horizonte", "Fundación Educativa del Caribe", "Instituto San Judas"],
  SEDE_JORNADA: ["Sede Principal · Mañana", "Sede Principal · Tarde", "Sede Norte · Tarde"],
  JORNADA: ["Mañana", "Tarde", "Sabatina"],
  NIVEL_ENSENANZA: ["Preescolar", "Básica primaria", "Básica secundaria", "Media"],
  GRADO: ["6°", "7°", "8°", "9°", "10°", "11°"],
  GRUPO: ["6°A", "6°B", "7°A", "7°B", "8°A"],
  PROFESIONAL: ["Laura Ortiz", "Andrea Pardo", "Diana Torres"],
  TIPO_EVALUADO: ["Docente", "Coordinador"],
}

const AGRUPACION_DE_ROTULO: Record<string, AgrupacionDesglose> = {
  Oferente: "OFERENTE",
  Establecimiento: "ESTABLECIMIENTO",
  "Sede y Jornada": "SEDE_JORNADA",
}

/** Columna que abre la lista de estudiantes (H.1.IND.3): «Faltan por matricular» del cupo contratado. */
const COLUMNA_ESTUDIANTES: Record<string, string> = { "IND.1": "c4" }

/** Listas de estudiantes con «Buscar por nombre o documento» y sin corte (a la fecha de hoy), como H.1.IND.4. */
const CON_BUSCADOR = new Set(["IND.4"])

/** Tablas fijas a la fecha de hoy, sin filtros, sin Agrupar por y sin corte (H.1.IND.12 y su versión del establecimiento, IND.20). */
const SIN_FILTROS = new Set(["IND.12", "IND.20"])

/** Avance de la evaluación de desempeño (H.1.IND.30 y 31): el ciclo de solo lectura en lugar del corte, solo el filtro
 *  de la primera agrupación y Agrupar por ella o Tipo de evaluado. */
const CICLO_EVALUACION: Record<string, string> = {
  "IND.30": "Ciclo 2026 de los establecimientos",
  "IND.31": "Ciclo 2026",
  // Rectores: una fila por establecimiento, solo el filtro Establecimiento y sin Agrupar por.
  "IND.32": "Ciclo de rectores 2026",
}

/** Ciclos que se pueden elegir (H.1.IND.31: «Ciclo [Ciclo 2026 ▾]»); el primero es el vigente. */
const CICLOS_ELEGIBLES: Record<string, { id: number; nombre: string }[]> = {
  "IND.31": [
    { id: 3, nombre: "Ciclo 2026" },
    { id: 2, nombre: "Ciclo 2025" },
    { id: 1, nombre: "Ciclo 2024" },
  ],
}

/** Un ciclo anterior ya cerró: todas sus evaluaciones quedaron en firme. */
const cicloCerrado = (id: string, ciclo?: number) => {
  const lista = CICLOS_ELEGIBLES[id]
  return Boolean(lista && ciclo != null && ciclo !== lista[0].id)
}
const enFirme = (f: FilaTabla): FilaTabla => ({ ...f, c2: 0, c3: 0, c4: 0, c5: 0, c6: f.c1, c7: 100 })

/** Columnas de estado de cada pantalla, con el tono de cada valor (prototipo H.1.IND.4). */
const TONOS: Record<string, Record<string, Record<string, TonoEstado>>> = {
  "IND.4": {
    c4: { "Circuito oficial": "warning", "Otro oferente": "warning", "Duplicado en el SIMAT": "warning" },
    c5: { Pendiente: "warning", "Sin solicitud": "muted" },
  },
  "IND.32": {
    c1: { "En seguimiento": "info", Valorada: "info", Notificada: "info", "En recurso": "warning", "En firme": "success" },
  },
}

const sinTildes = (s: unknown) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

/** Pantalla del prototipo del indicador para el nivel del rol (la del otro nivel si ese no la tiene). */
export function pantallaDesglose(codigo: string, territorial: boolean, excluidos = false): TablaPrototipo | null {
  const p = PANTALLAS[codigo]
  if (!p) return null
  const [propia, otra] = excluidos
    ? territorial
      ? [p.excluidosTerritorial, p.excluidosEstablecimiento]
      : [p.excluidosEstablecimiento, p.excluidosTerritorial]
    : territorial
      ? [p.territorial, p.establecimiento]
      : [p.establecimiento, p.territorial]
  const id = propia ?? otra
  return id ? (DESGLOSES_PROTOTIPO[id] ?? null) : null
}

export const tieneExcluidos = (codigo: string, territorial: boolean) => pantallaDesglose(codigo, territorial, true) != null

/** Agrupación de la primera columna del prototipo; null si la tabla es una lista sin agrupar (varias columnas de texto). */
export function agrupacionDePantalla(t: TablaPrototipo): AgrupacionDesglose | null {
  if (t.columnas.filter((c) => c.tipo === "TEXTO").length > 1) return null
  return AGRUPACION_DE_ROTULO[t.columnas[0].rotulo] ?? null
}

/** Grupos de una agrupación: los del prototipo en su agrupación inicial, los genéricos en las demás. */
export function gruposDe(t: TablaPrototipo, dimension: AgrupacionDesglose) {
  return agrupacionDePantalla(t) === dimension ? t.filas.map((f) => String(f.grupo)) : GRUPOS[dimension]
}

const redondeo1 = (n: number) => Math.round(n * 10) / 10

/** Total de unas filas: suma de cantidades y promedio de porcentajes (el mock no conoce numerador y denominador). */
function totalDe(t: TablaRow, filas: FilaTabla[]): FilaTabla {
  return Object.fromEntries(
    t.columnas.map((c, i) => {
      if (i === 0) return [c.id, "Total"]
      const valores = filas.map((f) => f[c.id]).filter((v): v is number => typeof v === "number")
      if (c.tipo === "TEXTO" || valores.length === 0) return [c.id, null]
      const suma = valores.reduce((a, v) => a + v, 0)
      return [c.id, c.tipo === "PORCENTAJE" ? redondeo1(suma / valores.length) : suma]
    }),
  )
}

/**
 * Filas de una agrupación distinta de la del prototipo: cada cantidad del Total repartida con pesos fijos entre
 * los grupos (la suma da el Total) y cada porcentaje cerca del Total.
 */
function filasRepartidas(t: TablaPrototipo, grupos: string[]): FilaTabla[] {
  const pesos = grupos.map((_, i) => ((i * 7 + 3) % 5) + 2)
  const sumaPesos = pesos.reduce((a, p) => a + p, 0)
  const total = t.total ?? totalDe(t, t.filas)
  return grupos.map((grupo, i) => {
    const fila: FilaTabla = { clave: i + 1 }
    t.columnas.forEach((c, j) => {
      const base = total[c.id]
      if (j === 0) fila[c.id] = grupo
      else if (typeof base !== "number") fila[c.id] = null
      else if (c.tipo === "PORCENTAJE") fila[c.id] = Math.min(100, Math.max(0, redondeo1(base + (((i * 13) % 11) - 5) * 1.3)))
      else {
        // El último grupo se lleva el resto, para que la suma sea exacta.
        const previos = grupos.slice(0, i).reduce((a, _, k) => a + Math.floor((base * pesos[k]) / sumaPesos), 0)
        fila[c.id] = i === grupos.length - 1 ? base - previos : Math.floor((base * pesos[i]) / sumaPesos)
      }
    })
    return fila
  })
}

/** Opciones del desglose de un indicador con pantalla en el prototipo; null para usar las genéricas. */
export function opcionesDesglosePrototipo(
  codigo: string,
  titulo: string,
  territorial: boolean,
): OpcionesDesgloseRow | null {
  const t = pantallaDesglose(codigo, territorial)
  if (!t) return null
  if (DESGLOSES_POR_PROFESIONAL.has(idDe(t))) return opcionesPorProfesional(t, titulo, territorial)
  const primera = agrupacionDePantalla(t)
  const dimensiones: AgrupacionDesglose[] = !primera
    ? []
    : territorial
      ? [primera, "JORNADA", "NIVEL_ENSENANZA", "GRADO", "GRUPO"]
      : [primera, "NIVEL_ENSENANZA", "GRADO", "GRUPO"]
  const opciones = (d: AgrupacionDesglose) => gruposDe(t, d).map((nombre, i) => ({ id: i + 1, nombre }))
  const rotulo = (d: AgrupacionDesglose) => (d === primera ? t.columnas[0].rotulo : ROTULOS[d])
  const fija = SIN_FILTROS.has(idDe(t))
  const ciclo = CICLO_EVALUACION[idDe(t)] ?? null
  if (ciclo && !primera)
    return {
      titulo,
      corte: null,
      ciclo,
      nivel: territorial ? "TERRITORIAL" : "ESTABLECIMIENTO",
      descripcion: t.nota,
      filtros: [{ id: "ESTABLECIMIENTO", rotulo: t.columnas[0].rotulo, opciones: t.filas.map((f, i) => ({ id: i + 1, nombre: String(f.grupo) })) }],
      agrupar_por: [],
      agrupar_inicial: null,
      mostrar: false,
    }
  if (ciclo && primera)
    return {
      titulo,
      corte: null,
      ciclo: CICLOS_ELEGIBLES[idDe(t)] ? null : ciclo,
      ciclos: CICLOS_ELEGIBLES[idDe(t)] ?? null,
      nivel: territorial ? "TERRITORIAL" : "ESTABLECIMIENTO",
      descripcion: t.nota,
      filtros: [{ id: primera, rotulo: rotulo(primera), opciones: opciones(primera) }],
      agrupar_por: [primera, "TIPO_EVALUADO"],
      agrupar_inicial: primera,
      mostrar: false,
    }
  return {
    titulo,
    corte: CON_BUSCADOR.has(idDe(t)) || fija ? null : "2027-04-30",
    nivel: territorial ? "TERRITORIAL" : "ESTABLECIMIENTO",
    descripcion: t.nota,
    buscar: CON_BUSCADOR.has(idDe(t)),
    filtros: !primera || fija
      ? []
      : [
          { id: primera, rotulo: rotulo(primera), opciones: opciones(primera) },
          ...(territorial ? [{ id: "JORNADA", rotulo: "Jornada", opciones: opciones("JORNADA") }] : []),
          { id: "NIVEL_ENSENANZA", rotulo: "Nivel de enseñanza", opciones: opciones("NIVEL_ENSENANZA") },
          { id: "GRADO", rotulo: "Grado", opciones: opciones("GRADO") },
        ],
    agrupar_por: fija ? [] : dimensiones,
    agrupar_inicial: fija ? null : primera,
    mostrar: tieneExcluidos(codigo, territorial),
  }
}

const ROTULOS: Record<AgrupacionDesglose, string> = {
  ESTABLECIMIENTO: "Establecimiento",
  OFERENTE: "Oferente",
  SEDE_JORNADA: "Sede y Jornada",
  JORNADA: "Jornada",
  NIVEL_ENSENANZA: "Nivel de enseñanza",
  GRADO: "Grado",
  GRUPO: "Grupo",
  PROFESIONAL: "Profesional de orientación",
  TIPO_EVALUADO: "Tipo de evaluado",
}

/** Desglose de un indicador con pantalla en el prototipo; null para usar el genérico. */
export function desglosePrototipo(
  codigo: string,
  territorial: boolean,
  agruparPor: AgrupacionDesglose | null,
  mostrar: "RESULTADO" | "EXCLUIDOS",
  filtros: Record<string, number[]>,
  texto = "",
  ciclo?: number,
): DesgloseRow | null {
  const base = pantallaDesglose(codigo, territorial)
  const t = mostrar === "EXCLUIDOS" ? pantallaDesglose(codigo, territorial, true) : base
  if (!t || !base) return null
  if (DESGLOSES_POR_PROFESIONAL.has(idDe(base))) return desglosePorProfesional(base, agruparPor, filtros)
  // Listas sin agrupar (matrícula duplicada, estudiantes por profesional): las filas tal cual.
  const primera = agrupacionDePantalla(base)
  if (!primera) {
    const buscado = sinTildes(texto).trim()
    const elegidos = filtros.ESTABLECIMIENTO ?? []
    const filas = listaCompleta(codigo, t)
      .filter((f) => elegidos.length === 0 || elegidos.includes(Number(f.clave)))
      .filter((f) => !buscado || sinTildes(f.grupo).includes(buscado) || sinTildes(f.c1).includes(buscado))
    const tonos = TONOS[idDe(t)] ?? {}
    const columnas = t.columnas.map((c) => (tonos[c.id] ? { ...c, tonos: tonos[c.id] } : c))
    return { columnas, filas, total: t.total, total_count: filas.length }
  }
  const dimension = agruparPor ?? primera
  const elegidos = filtros[dimension] ?? []
  const grupos = gruposDe(base, dimension)
  const todas =
    dimension === primera
      ? t.filas.map((f, i) => ({ ...f, clave: i + 1 }))
      : filasRepartidas(t, grupos)
  const filas = todas.filter((_, i) => elegidos.length === 0 || elegidos.includes(i + 1))
  const columnas: TablaRow["columnas"] = t.columnas.map((c, i) =>
    i === 0
      ? { ...c, rotulo: dimension === primera ? c.rotulo : ROTULOS[dimension] }
      : mostrar === "RESULTADO" && COLUMNA_ESTUDIANTES[idDe(t)] === c.id && dimension === primera
        ? { ...c, enlace: "ESTUDIANTES" }
        : c,
  )
  const cerrar = cicloCerrado(idDe(base), ciclo) ? enFirme : (f: FilaTabla) => f
  return {
    columnas,
    filas: filas.map(cerrar),
    total: cerrar(elegidos.length === 0 && t.total ? t.total : totalDe(t, filas)),
    total_count: filas.length,
  }
}

const idDe = (t: TablaPrototipo) => Object.entries(DESGLOSES_PROTOTIPO).find(([, v]) => v === t)?.[0] ?? ""

/** Las listas de estudiantes del prototipo traen tres filas de muestra; el mock completa las que dice la nota. */
function listaCompleta(codigo: string, t: TablaPrototipo): FilaTabla[] {
  const cantidad = codigo === "CO_MATRICULA_DUPLICADA" ? 14 : t.filas.length
  return Array.from({ length: cantidad }, (_, i) => {
    const muestra = t.filas[i % t.filas.length]
    if (i < t.filas.length) return { ...muestra, clave: i + 1 }
    return { ...muestra, clave: i + 1, grupo: documento(i), c1: nombreEstudiante(i) }
  })
}

const NOMBRES = ["Ana Sofía", "Valentina", "Laura", "Juan David", "Santiago", "Mariana", "Samuel", "Isabella", "Mateo", "Daniela", "Sebastián", "Gabriela", "Nicolás", "Sara"]
const APELLIDOS = ["Pérez", "Mora", "Gil", "Rojas", "Castro", "Vargas", "Ortiz", "Quintero", "Gómez", "Santos", "Herrera", "Ramírez", "Torres", "Díaz"]

export const nombreEstudiante = (i: number) =>
  `${NOMBRES[i % NOMBRES.length]} ${APELLIDOS[(i * 3) % APELLIDOS.length]} ${APELLIDOS[(i * 5 + 2) % APELLIDOS.length]}`
export const documento = (i: number) => String(1098765000 + ((i * 7919) % 99000))

/**
 * Estudiantes de una celda «Faltan por matricular» (H.1.IND.3): tantos como diga la celda, con las tres filas del
 * prototipo de primeras. Null si el indicador o la fila no existen.
 */
export function estudiantesDesglose(codigo: string, territorial: boolean, clave: number) {
  const t = pantallaDesglose(codigo, territorial)
  const columna = t ? COLUMNA_ESTUDIANTES[idDe(t)] : null
  const fila = t?.filas[clave - 1]
  const lista = DESGLOSES_PROTOTIPO["IND.3"]
  if (!t || !columna || !fila) return null
  const cantidad = Number(fila[columna]) || 0
  const sedes = ["Sede principal · 6°", "Sede 2 · 6°", "Sede 2 · 7°", "Sede principal · 8°", "Sede 3 · 9°"]
  const filas: FilaTabla[] = Array.from({ length: cantidad }, (_, i) =>
    i < lista.filas.length
      ? ({ ...lista.filas[i], clave: i + 1 } as FilaTabla)
      : {
          clave: i + 1,
          grupo: documento(i + clave * 100),
          c1: nombreEstudiante(i + clave * 3),
          c2: sedes[i % sedes.length],
          c3: i % 4 === 0 ? "Asignada" : "Reservada",
          c4: Math.max(1, 40 - ((i * 3) % 38)),
        },
  )
  const columnaRotulo = t.columnas.find((c) => c.id === columna)!.rotulo
  return {
    titulo: `${columnaRotulo} · ${fila.grupo}`,
    columnas: lista.columnas,
    filas,
  }
}
