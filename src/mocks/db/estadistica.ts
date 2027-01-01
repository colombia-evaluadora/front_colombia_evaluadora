// Datos de la Estadística de rendimiento con la forma snake_case del backend (cifras de las capturas A.5.EST.1 y 7).

const ROTULOS = {
  rotulo_area: "Asignatura",
  rotulo_ejecucion: "Actividad",
  rotulo_ejecucion_plural: "Actividades",
  rotulo_instrumento: "Unidad temática",
}

const opcion = (
  tipo: string,
  pk: number,
  nombre: string,
  orden: number,
  valor: string | null = null,
  extra: Record<string, unknown> = {},
  fk_padre: number | null = null,
) => ({ tipo, pk, valor, nombre, fk_padre, extra, orden })

const CONTEXTO_GRUPO = {
  preseleccionado: false,
  pk_tperiodo_academico: 301,
  es_formativo: false,
  fk_tsede: 1,
  sede: "IE Central",
  fk_tlv_jornada: 11,
  jornada: "Mañana",
}

const AGRUPACIONES: [string, string, number][] = [
  ["GRUPO", "Grupo", 1],
  ["GRADO", "Grado", 2],
  ["NIVEL", "Nivel de enseñanza", 2],
  ["SEDE", "Sede", 5],
  ["JORNADA", "Jornada", 4],
  ["AREA", "Asignatura", 3],
  ["PERIODO_EVALUACION", "Período de evaluación", 3],
  ["ESTABLECIMIENTO", "Establecimiento", 6],
]

const FORMAS: [string, string][] = [
  ["TABLA", "Tabla"],
  ["GRAFICO", "Gráfico"],
  ["RANKING_PROMEDIO", "Ranking por promedio"],
  ["RANKING_REPROBACION", "Ranking por reprobación"],
  ["DIAGRAMA_CAJA", "Diagrama de caja"],
  ["DISPERSION", "Dispersión"],
]

export const OPCIONES_ESTADISTICA = [
  opcion("ESTABLECIMIENTO", 1, "IE Central", 1),
  opcion("ESTABLECIMIENTO", 2, "IE Los Pinos", 2),
  opcion("SEDE", 1, "IE Central", 1, null, {}, 1),
  opcion("SEDE", 2, "IE Los Pinos", 2, null, {}, 2),
  opcion("ANIO", 2027, "2027", 1, null, { es_actual: true }),
  opcion("JORNADA", 11, "Mañana", 1, null, { en_curso: true }),
  opcion(
    "PERIODO_ACADEMICO",
    301,
    "2027 · Mañana · Anual · C1",
    1,
    null,
    { fecha_inicio: "2027-01-25", fecha_fin: "2027-11-30", sede: "IE Central", fk_tlv_jornada: 11, jornada: "Mañana" },
    1,
  ),
  opcion("PERIODO_EVALUACION", 201, "Período 1", 1, null, { abreviacion: "PE1" }, 301),
  opcion("PERIODO_EVALUACION", 202, "Período 2", 2, null, { abreviacion: "PE2" }, 301),
  opcion("PERIODO_EVALUACION", 203, "Período 3", 3, null, { abreviacion: "PE3" }, 301),
  opcion("PERIODO_EVALUACION", -1, "Informe final", 999, null, { exclusivo: true }),
  opcion("GRUPO", 501, "6°A", 1, null, CONTEXTO_GRUPO, 6),
  opcion("GRUPO", 502, "6°B", 2, null, CONTEXTO_GRUPO, 6),
  opcion("GRUPO", 503, "7°A", 3, null, CONTEXTO_GRUPO, 7),
  ...AGRUPACIONES.map(([valor, nombre, max], i) =>
    opcion("AGRUPAR_POR", 900 + i, nombre, i + 1, valor, { max_niveles: max, ...ROTULOS }),
  ),
  ...FORMAS.map(([valor, nombre], i) => opcion("MOSTRAR", 950 + i, nombre, i + 1, valor)),
]

type Conteos = [superior: number, alto: number, basico: number, bajo: number]

function fila(
  nivel: number,
  etiquetas: string[],
  n: number,
  promedio: number,
  conteos: Conteos,
  conPerdidas: number,
  porGenero: boolean,
  esArea: boolean,
) {
  const pct = (c: number) => Math.round((c / n) * 10000) / 100
  const femenino = Math.ceil(n / 2)
  return {
    nivel,
    etiqueta_1: etiquetas[0] ?? null,
    etiqueta_2: etiquetas[1] ?? null,
    etiqueta_3: etiquetas[2] ?? null,
    etiqueta_4: etiquetas[3] ?? null,
    etiqueta_5: etiquetas[4] ?? null,
    etiqueta_6: etiquetas[5] ?? null,
    n,
    promedio,
    promedio_pct: promedio * 10,
    es_numerico: true,
    promedio_valoracion: null,
    promedio_simbolo: null,
    distribucion: ["Superior", "Alto", "Básico", "Bajo"].map((valoracion, i) => ({
      valoracion,
      cantidad: conteos[i],
      porcentaje: pct(conteos[i]),
    })),
    con_perdidas: conPerdidas,
    sin_perdidas: n - conPerdidas,
    pct_aprobacion: esArea ? pct(n - conPerdidas) : null,
    pct_reprobacion: esArea ? pct(conPerdidas) : null,
    por_genero: porGenero
      ? [
          { genero: "Femenino", cantidad: femenino, promedio: promedio + 0.1, promedio_pct: (promedio + 0.1) * 10 },
          { genero: "Masculino", cantidad: n - femenino, promedio: promedio - 0.1, promedio_pct: (promedio - 0.1) * 10 },
        ]
      : null,
    pct_transicion: null as number | null,
    ...ROTULOS,
  }
}

const CADENAS_MOCK: Record<string, string[]> = {
  PERIODO_EVALUACION: ["Período 1", "Sexto", "6°A"],
  ESTABLECIMIENTO: ["IE Central", "IE Central", "Mañana", "Básica secundaria", "Sexto", "6°A"],
}

export function tablaEstadisticaMock(agrupar: string, desglosar: boolean, niveles: number | null, porGenero: boolean) {
  const esArea = agrupar === "AREA"
  const f = (nivel: number, etiquetas: string[], n: number, prom: number, c: Conteos, con: number) =>
    fila(nivel, etiquetas, n, prom, c, con, porGenero, esArea)
  const hasta = desglosar ? (niveles ?? 3) : 1
  const total = f(0, [], 93, 7.4, [11, 26, 47, 9], 20)
  const cadena = CADENAS_MOCK[agrupar]
  const filas = cadena
    ? cadena.map((_, i) => f(i + 1, cadena.slice(0, i + 1), 93, 7.4, [11, 26, 47, 9], 20))
    : agrupar === "NIVEL"
      ? [
          f(1, ["Básica secundaria"], 93, 7.4, [11, 26, 47, 9], 20),
          f(2, ["Básica secundaria", "Sexto"], 62, 7.3, [6, 16, 33, 7], 15),
          f(2, ["Básica secundaria", "Séptimo"], 31, 7.6, [5, 10, 14, 2], 5),
        ]
      : [
          f(1, ["6°A"], 32, 7.4, [4, 9, 17, 2], 6),
          f(1, ["6°B"], 30, 7.1, [2, 7, 16, 5], 9),
          f(1, ["7°A"], 31, 7.6, [5, 10, 14, 2], 5),
        ]
  const visibles = filas.filter((x) => x.nivel <= hasta)
  return agrupar === "AREA" || agrupar === "PERIODO_EVALUACION" ? visibles : [...visibles, total]
}

export const contextoEstadisticaMock = (periodos: number[]) => {
  const aviso = (tipo: string, mensaje: string, periodo: number | null) => ({
    tipo,
    mensaje,
    fk_tgrupo: null,
    grupo: null,
    fk_tperiodo_evaluacion: periodo,
    ...ROTULOS,
  })
  if (!periodos.includes(202)) return [aviso("CALIFICADO_CON_DEFINITIVAS", "Calificado con definitivas", null)]
  const avisos = [aviso("PERIODO_SIN_DEFINITIVAS", "El período elegido aún no tiene definitivas guardadas.", 202)]
  if (periodos.length >= 2) {
    avisos.push(aviso("TRANSICION_INSUFICIENTE", "Se necesitan al menos dos períodos con definitivas guardadas.", null))
  }
  return avisos
}
