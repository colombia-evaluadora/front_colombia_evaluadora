// Filas de las demás vistas de la Estadística (cifras de las capturas A.5.EST.3–14), con la forma del backend.

const ESCALA = { formato_valor: "DIEZ", es_numerico: true }

const agrupada = (puesto: number, etiqueta: string, n: number, promedio: number, pct: number) => ({
  puesto,
  etiqueta,
  n,
  promedio,
  pct_reprobacion: pct,
  por_genero: null,
  fk_tmatricula: null,
  ...ESCALA,
})

const estudiante = (
  id: number,
  puesto: number | null,
  nombre: string,
  genero: string,
  ra: number | null,
  ganadas: number | null,
  marca: string | null = null,
) => ({
  puesto,
  fk_tmatricula: id,
  documento: `T.I. 10987654${id}`,
  estudiante: nombre,
  grupo: "6°A",
  genero,
  ra,
  ganadas,
  perdidas: ganadas == null ? null : 5 - ganadas,
  marca,
  ...ESCALA,
})

export function rankingMock(incluirEstudiantes: boolean, porGenero: boolean) {
  if (incluirEstudiantes) {
    return [
      estudiante(33, 1, "Valentina Rojas Peña", "Femenino", 9, 5),
      estudiante(21, 2, "Ana Ruiz Gómez", "Femenino", 8.4, 5),
      estudiante(55, 3, "Mariana Castro León", "Femenino", 7.9, 5),
      estudiante(70, 3, "Tomás Díaz Arango", "Masculino", 7.9, 5),
      estudiante(12, 5, "Luis Pérez Rincón", "Masculino", 6.5, 4),
      estudiante(99, null, "Sara Gil Moreno", "Femenino", null, null, "Ret"),
    ]
  }
  const filas = [agrupada(1, "7°A", 31, 7.6, 16), agrupada(2, "6°A", 32, 7.4, 19), agrupada(3, "6°B", 30, 7.1, 30)]
  return porGenero
    ? filas.map((f) => ({
        ...f,
        por_genero: [
          { genero: "Femenino", cantidad: Math.ceil(f.n / 2), promedio: f.promedio + 0.1, promedio_pct: null },
          { genero: "Masculino", cantidad: Math.floor(f.n / 2), promedio: f.promedio - 0.1, promedio_pct: null },
        ],
      }))
    : filas
}

export const ACTIVIDADES_MOCK = (
  [
    ["Taller de fracciones", 30, 7.2, 1.1, 83],
    ["Evaluación escrita", 30, 6.4, 1.8, 67],
    ["Exposición oral", 30, 8, 0.7, 100],
    ["Quiz de geometría", 29, 6.9, 1.4, 76],
    ["Proyecto de aula", 28, 7.6, 0.9, 93],
  ] as const
).map(([titulo, n, promedio, desviacion, aprobacion], i) => ({
  fk_tactividad: i + 1,
  titulo,
  fk_tgrupo: 501,
  grupo: "6°A",
  n,
  promedio,
  desviacion,
  pct_aprobacion: aprobacion,
  pct_reprobacion: 100 - aprobacion,
  promedio_valoracion: null,
  promedio_simbolo: null,
  rotulo_ejecucion: "Actividad",
  ...ESCALA,
}))

export const TRANSICION_MOCK = (
  [
    [501, "6°A", 32, 7.4, 7.6, 6, 4, 66.67],
    [502, "6°B", 30, 7.1, 7.3, 9, 5, 55.56],
    [503, "7°A", 31, 7.6, 7.5, 5, 3, 60],
  ] as const
).map(([fk_tgrupo, grupo, n, inicial, final, noAprobatorios, pasan, pct]) => ({
  fk_tgrupo,
  grupo,
  periodo_inicial: "Período 1",
  periodo_final: "Período 3",
  n,
  promedio_inicial: inicial,
  promedio_final: final,
  promedio_inicial_pct: inicial * 10,
  promedio_final_pct: final * 10,
  no_aprobatorios_inicial: noAprobatorios,
  pasan,
  pct_transicion: pct,
  ...ESCALA,
}))

export const CAJA_MOCK = (
  [
    ["6°A", 32, 3.8, 6.2, 7.4, 8.5, 9.8],
    ["6°B", 30, 2.9, 5.8, 7.1, 8.2, 9.6],
    ["7°A", 31, 4.1, 6.5, 7.7, 8.6, 9.7],
  ] as const
).map(([etiqueta, n, minimo, q1, mediana, q3, maximo]) => ({ etiqueta, n, minimo, q1, mediana, q3, maximo, ...ESCALA }))

export const DISPERSION_MOCK = (
  [
    [501, "6°A", 94, 7.4, "Estable"],
    [502, "6°B", 88, 7.1, "Alto rendimiento con baja asistencia"],
    [503, "7°A", 95, 7.6, "Estable"],
    [504, "7°B", 86, 5.4, "Riesgo crítico"],
    [505, "8°A", 92, 5.7, "Refuerzo académico"],
  ] as const
).map(([clave, etiqueta, pct_asistencia, promedio, cuadrante]) => ({
  clave,
  etiqueta,
  pct_asistencia,
  promedio,
  cuadrante,
  limite_x: 90,
  limite_y: 6,
  ...ESCALA,
}))

export function evolucionMock(matriculas: number[]) {
  const nombres = new Map(rankingMock(true, false).map((f) => [f.fk_tmatricula, "estudiante" in f ? f.estudiante : ""]))
  return matriculas.flatMap((id) =>
    ["PE1", "PE2", "PE3"].map((periodo, i) => ({
      fk_tmatricula: id,
      estudiante: nombres.get(id) ?? `Estudiante ${id}`,
      etiqueta: null,
      grupo: "6°A",
      periodo,
      ra: 8.1 + i * 0.25,
      ra_valoracion: null,
      ra_simbolo: null,
      pct_asistencia: 98 - i,
      anotaciones_negativas: i,
      ...ESCALA,
    })),
  )
}
