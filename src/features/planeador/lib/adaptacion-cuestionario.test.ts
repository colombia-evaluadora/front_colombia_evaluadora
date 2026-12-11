import { describe, expect, it } from "vitest"

import type { Adaptacion } from "@/features/planeador/api/types/actividad"
import type { AdaptacionCuestionarioBorrador, CuestionarioAdaptacion } from "@/features/planeador/api/types/cuestionario"
import {
  ADAPTACION_CUESTIONARIO,
  adaptacionCuestionarioVacia,
  adaptacionesConCuestionario,
  duracionEstudianteTexto,
  planAdaptacionesCuestionario,
  toGuardarAdaptacionInput,
  validarAdaptacionCuestionario,
} from "@/features/planeador/lib/adaptacion-cuestionario"
import { TIPO_PREGUNTA } from "@/features/planeador/lib/cuestionario-validaciones"

const ventana = { inicio: "2027-05-20", fin: "2027-05-26" }

const borrador = (over: Partial<AdaptacionCuestionarioBorrador> = {}): AdaptacionCuestionarioBorrador => ({
  ...adaptacionCuestionarioVacia(),
  ...over,
})

const pregunta = {
  id: 1,
  tipo: TIPO_PREGUNTA.abierta,
  enunciado: "Explique",
  puntajeMax: 5,
  opciones: [],
}

const adaptacion = (over: Partial<Adaptacion> = {}): Adaptacion => ({
  tipo: "Cognitiva",
  especificacionTipo: "",
  descripcion: "x",
  versionModificada: "no",
  versionModificadaRef: "",
  nombrePlantilla: "",
  aplicaA: "Estudiantes específicos",
  estudiantesIds: [10],
  archivos: [],
  ...over,
})

const asignados = [
  { matriculaId: 10, pkTactividadEstudiante: 100 },
  { matriculaId: 11, pkTactividadEstudiante: 101 },
]

const guardada = (over: Partial<CuestionarioAdaptacion> = {}): CuestionarioAdaptacion => ({
  pkTactividadEstudiante: 100,
  estudiante: "Ana",
  tipos: [ADAPTACION_CUESTIONARIO.tiempo],
  tiempoAdicionalMin: 20,
  apertura: null,
  cierre: null,
  version: null,
  ...over,
})

describe("duracionEstudianteTexto", () => {
  it("suma la base y el adicional", () => {
    expect(duracionEstudianteTexto(30, 20)).toBe("50 min (30 + 20)")
  })

  it("sin base o sin adicional queda vacío", () => {
    expect(duracionEstudianteTexto(null, 20)).toBe("")
    expect(duracionEstudianteTexto(30, undefined)).toBe("")
  })
})

describe("validarAdaptacionCuestionario", () => {
  it("pide elegir al menos un tipo", () => {
    expect(validarAdaptacionCuestionario(borrador()).tipos).toBeDefined()
  })

  it("el tiempo adicional va de 1 a 600", () => {
    const tipos = [ADAPTACION_CUESTIONARIO.tiempo]
    expect(validarAdaptacionCuestionario(borrador({ tipos })).tiempoAdicionalMin).toBeDefined()
    expect(validarAdaptacionCuestionario(borrador({ tipos, tiempoAdicionalMin: 601 })).tiempoAdicionalMin).toBeDefined()
    expect(validarAdaptacionCuestionario(borrador({ tipos, tiempoAdicionalMin: 20 }))).toEqual({})
  })

  it("el cierre es posterior a la apertura y está dentro de la actividad", () => {
    const tipos = [ADAPTACION_CUESTIONARIO.ventana]
    const valido = borrador({ tipos, apertura: "2027-05-20T08:00", cierre: "2027-05-26T18:00" })
    expect(validarAdaptacionCuestionario(valido, ventana)).toEqual({})
    expect(validarAdaptacionCuestionario({ ...valido, cierre: "2027-05-20T07:00" }, ventana).cierre).toBeDefined()
    expect(validarAdaptacionCuestionario({ ...valido, cierre: "2027-05-27T08:00" }, ventana).cierre).toBeDefined()
    expect(validarAdaptacionCuestionario({ ...valido, apertura: "2027-05-19T08:00" }, ventana).apertura).toBeDefined()
  })

  it("la versión alternativa pide instrucciones y preguntas", () => {
    const tipos = [ADAPTACION_CUESTIONARIO.version]
    const errores = validarAdaptacionCuestionario(borrador({ tipos }))
    expect(errores.instrucciones).toBeDefined()
    expect(errores.preguntas).toBeDefined()
    expect(validarAdaptacionCuestionario(borrador({ tipos, instrucciones: "Lea", preguntas: [pregunta] }))).toEqual({})
  })

  it("los campos de un tipo no elegido no se validan", () => {
    const tipos = [ADAPTACION_CUESTIONARIO.tiempo]
    expect(validarAdaptacionCuestionario(borrador({ tipos, tiempoAdicionalMin: 5, apertura: "basura" }))).toEqual({})
  })
})

describe("toGuardarAdaptacionInput", () => {
  it("solo manda lo del tipo elegido", () => {
    const input = toGuardarAdaptacionInput(
      1,
      100,
      borrador({
        tipos: [ADAPTACION_CUESTIONARIO.tiempo],
        tiempoAdicionalMin: 20,
        apertura: "2027-05-20T08:00",
        instrucciones: "sobrante",
        preguntas: [pregunta],
      }),
    )
    expect(input).toMatchObject({ tiempoAdicionalMin: 20, apertura: null, cierre: null, instrucciones: null, preguntas: [] })
  })

  it("las fechas particulares viajan con segundos", () => {
    const input = toGuardarAdaptacionInput(
      1,
      100,
      borrador({ tipos: [ADAPTACION_CUESTIONARIO.ventana], apertura: "2027-05-20T08:00", cierre: "2027-05-26T18:00" }),
    )
    expect(input).toMatchObject({ tiempoAdicionalMin: null, apertura: "2027-05-20T08:00:00", cierre: "2027-05-26T18:00:00" })
  })
})

describe("planAdaptacionesCuestionario", () => {
  const conTiempo = borrador({ tipos: [ADAPTACION_CUESTIONARIO.tiempo], tiempoAdicionalMin: 20 })

  const fila = (over: Partial<Adaptacion> = {}) => adaptacion({ pk: 1, cuestionario: conTiempo, ...over })
  const plan = (
    actual: Adaptacion[],
    iniciales: Adaptacion[],
    guardadas: CuestionarioAdaptacion[],
    asig: typeof asignados | undefined = asignados,
  ) => planAdaptacionesCuestionario(1, actual, iniciales, asig, guardadas)

  it("no escribe lo que no cambió", () => {
    expect(plan([fila()], [fila()], [guardada()])).toEqual({ guardar: [], quitar: [], sinAplicar: [] })
  })

  it("sin asignados no escribe ni quita nada", () => {
    const tocada = fila({ cuestionario: borrador({ tipos: [ADAPTACION_CUESTIONARIO.tiempo], tiempoAdicionalMin: 40 }) })
    expect(planAdaptacionesCuestionario(1, [], [fila()], undefined, [guardada()])).toEqual({ guardar: [], quitar: [], sinAplicar: [] })
    expect(plan([tocada], [fila()], [guardada()], [])).toEqual({ guardar: [], quitar: [], sinAplicar: [] })
  })

  it("una guardada sin fila visible no se quita", () => {
    expect(plan([], [], [guardada()])).toEqual({ guardar: [], quitar: [], sinAplicar: [] })
    expect(plan([], [fila({ estudiantesIds: [11] })], [guardada()])).toEqual({ guardar: [], quitar: [], sinAplicar: [] })
  })

  it("quita de verdad lo que la fila mostraba y ya no está", () => {
    expect(plan([], [fila()], [guardada()]).quitar).toEqual([100])
    expect(plan([fila({ estudiantesIds: [] })], [fila()], [guardada()]).quitar).toEqual([100])
    const vaciada = fila({ cuestionario: borrador() })
    expect(plan([vaciada], [fila()], [guardada()]).quitar).toEqual([100])
  })

  it("una fila tocada se guarda en cada uno de sus estudiantes", () => {
    const tocada = fila({
      estudiantesIds: [10, 11],
      cuestionario: borrador({ tipos: [ADAPTACION_CUESTIONARIO.tiempo], tiempoAdicionalMin: 40 }),
    })
    const resultado = plan([tocada], [fila({ estudiantesIds: [10, 11] })], [guardada(), guardada({ pkTactividadEstudiante: 101 })])
    expect(resultado.guardar.map((g) => g.pkTactividadEstudiante)).toEqual([100, 101])
    expect(resultado.quitar).toEqual([])
  })

  it("una fila con estudiantes distintos sin tocar no escribe en ninguno", () => {
    const guardadas = [guardada(), guardada({ pkTactividadEstudiante: 101, tiempoAdicionalMin: 30 })]
    const [cargada] = adaptacionesConCuestionario([adaptacion({ pk: 1, estudiantesIds: [10, 11] })], asignados, guardadas)
    expect(cargada.cuestionarioDivergente).toBe(true)
    expect(plan([cargada], [cargada], guardadas)).toEqual({ guardar: [], quitar: [], sinAplicar: [] })
  })

  it("una adaptación nueva sin tipos no guarda nada", () => {
    expect(plan([adaptacion({ cuestionario: borrador() })], [], []).guardar).toEqual([])
  })

  it("avisa de quien aún no es estudiante de la actividad", () => {
    const resultado = plan([adaptacion({ cuestionario: conTiempo, estudiantesIds: [99] })], [], [])
    expect(resultado.guardar).toEqual([])
    expect(resultado.sinAplicar).toEqual([99])
  })

  it("un estudiante agregado a una fila sin tocar se escribe; los que ya estaban, no", () => {
    const agregado = fila({ estudiantesIds: [10, 11] })
    const resultado = plan([agregado], [fila()], [guardada()])
    expect(resultado.guardar.map((g) => g.pkTactividadEstudiante)).toEqual([101])
  })

  it("en una fila divergente el agregado no se escribe", () => {
    const agregado = fila({ estudiantesIds: [10, 11], cuestionarioDivergente: true })
    expect(plan([agregado], [fila()], [guardada()]).guardar).toEqual([])
  })

  it("un agregado sin pk se devuelve para guardar de nuevo", () => {
    const resultado = plan([fila({ estudiantesIds: [10, 99] })], [fila()], [guardada()])
    expect(resultado.guardar).toEqual([])
    expect(resultado.sinAplicar).toEqual([99])
  })
})

describe("adaptacionesConCuestionario", () => {
  it("carga la adaptación guardada del primer estudiante que la tiene", () => {
    const [cargada] = adaptacionesConCuestionario([adaptacion({ estudiantesIds: [11, 10] })], asignados, [guardada()])
    expect(cargada.cuestionario?.tiempoAdicionalMin).toBe(20)
    expect(cargada.cuestionarioDivergente).toBeUndefined()
  })

  it("sin guardada deja la adaptación igual", () => {
    const [cargada] = adaptacionesConCuestionario([adaptacion()], asignados, [])
    expect(cargada.cuestionario).toBeUndefined()
  })
})
