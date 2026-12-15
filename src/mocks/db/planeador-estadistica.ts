// «Estadística de mis actividades» (A.2.EST.1): filas con la forma de /planeador/estadistica/* y cifras del prototipo.

const ESCALA = { formato_valor: "DIEZ", es_numerico: true }

export const PERIODO_PE1 = 901
export const PERIODO_PE2 = 902
export const GRUPO_6A = 501
export const GRUPO_6B = 502
/** Un grupo que existe pero que el docente no dicta: la consulta con él responde 403. */
export const GRUPO_AJENO = 509

const GRUPOS_PROPIOS: Record<number, string> = { [GRUPO_6A]: "6°A", [GRUPO_6B]: "6°B" }

const opcion = (tipo: string, pk: number, valor: string | null, nombre: string, orden: number, extra = {}) => ({
  tipo,
  pk,
  valor,
  nombre,
  fk_padre: null,
  extra,
  orden,
})

export const OPCIONES_PLANEADOR_ESTADISTICA = [
  opcion("PERIODO_EVALUACION", PERIODO_PE1, null, "PE1", 1, { abreviacion: "PE1", periodo_academico: "2027 - Mañana" }),
  opcion("PERIODO_EVALUACION", PERIODO_PE2, null, "PE2", 2, { abreviacion: "PE2", periodo_academico: "2027 - Mañana" }),
  opcion("GRUPO", GRUPO_6A, null, "6°A", 1, { es_formativo: false }),
  opcion("GRUPO", GRUPO_6B, null, "6°B", 2, { es_formativo: false }),
  opcion("AGRUPAR_POR", 1, "ACTIVIDAD", "Actividad", 1, {
    fijo: true,
    rotulo_ejecucion: "Actividad",
    rotulo_ejecucion_plural: "Actividades",
  }),
  opcion("MOSTRAR", 2, "TABLA", "Tabla", 1),
  opcion("MOSTRAR", 3, "RANKING_REPROBACION", "Ranking por reprobación", 4),
  opcion("MOSTRAR", 4, "DIAGRAMA_CAJA", "Diagrama de caja", 5),
]

type Resumen = [titulo: string, n: number, promedio: number, desviacion: number, aprobacion: number]
type Caja = [minimo: number, q1: number, mediana: number, q3: number, maximo: number]

const ACTIVIDADES: Array<{ id: number; resumen: Resumen; caja: Caja }> = [
  { id: 1, resumen: ["Taller de fracciones", 30, 7.3, 1.1, 83], caja: [4.5, 6.5, 7.3, 8.1, 9.5] },
  { id: 2, resumen: ["Evaluación escrita", 30, 6.4, 1.8, 67], caja: [2.1, 5.2, 6.5, 7.9, 9.9] },
  { id: 3, resumen: ["Exposición oral", 29, 8, 0.7, 100], caja: [6.5, 7.7, 8, 8.5, 10] },
]

export const gruposElegidosPropios = (grupos: number[]) => grupos.every((g) => g in GRUPOS_PROPIOS)

const nombresGrupos = (grupos: number[]) => grupos.map((g) => ({ id: g, nombre: GRUPOS_PROPIOS[g] ?? String(g) }))

export const actividadesEstadisticaMock = (grupos: number[]) =>
  nombresGrupos(grupos).flatMap(({ id, nombre }) =>
    ACTIVIDADES.map(({ id: actividad, resumen: [titulo, n, promedio, desviacion, aprobacion] }) => ({
      fk_tactividad: actividad,
      titulo,
      asignatura: "Matemáticas",
      fk_tgrupo: id,
      grupo: nombre,
      n,
      promedio,
      promedio_pct: promedio * 10,
      desviacion,
      desviacion_pct: desviacion * 10,
      nota_maxima: 10,
      promedio_valoracion: null,
      promedio_simbolo: null,
      pct_aprobacion: aprobacion,
      pct_reprobacion: 100 - aprobacion,
      rotulo_ejecucion: "Actividad",
      ...ESCALA,
    })),
  )

export const cajaEstadisticaMock = (grupos: number[]) =>
  nombresGrupos(grupos).flatMap(({ nombre }) =>
    ACTIVIDADES.map(({ resumen: [titulo, n], caja: [minimo, q1, mediana, q3, maximo] }) => ({
      etiqueta: grupos.length > 1 ? `${titulo} - ${nombre}` : titulo,
      n,
      minimo,
      q1,
      mediana,
      q3,
      maximo,
      rotulo_ejecucion: "Actividad",
      ...ESCALA,
    })),
  )

/** Actividades de mayor a menor reprobación, con puesto de competición. */
export const rankingEstadisticaMock = (grupos: number[]) =>
  actividadesEstadisticaMock(grupos)
    .toSorted((a, b) => b.pct_reprobacion - a.pct_reprobacion)
    .map((a, i, todas) => ({
      puesto: i > 0 && todas[i - 1].pct_reprobacion === a.pct_reprobacion ? null : i + 1,
      etiqueta: grupos.length > 1 ? `${a.titulo} - ${a.grupo}` : a.titulo,
      n: a.n,
      promedio: a.promedio,
      pct_reprobacion: a.pct_reprobacion,
      por_genero: null,
      fk_tmatricula: null,
      ...ESCALA,
    }))
