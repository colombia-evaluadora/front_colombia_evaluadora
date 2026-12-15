import { describe, expect, it } from "vitest"

import type { CuestionarioBorrador, CuestionarioBorradorPregunta } from "@/features/planeador/api/types/cuestionario"
import {
  borradorVacio,
  faltantesCuestionario,
  formatoFechaHora,
  formatoFechaHoraCorto,
  parsePuntaje,
  textoIntentosIniciados,
  TIPO_PREGUNTA,
  validarPuntajeVersion,
  toGuardarInput,
  totalPuntaje,
  validarConfiguracion,
  validarPregunta,
} from "@/features/planeador/lib/cuestionario-validaciones"

const opcion = (id: number, texto: string, esCorrecta = false) => ({ id, texto, esCorrecta })

const unica = (over: Partial<CuestionarioBorradorPregunta> = {}): CuestionarioBorradorPregunta => ({
  id: 1,
  tipo: TIPO_PREGUNTA.unica,
  enunciado: "¿Cuál?",
  puntajeMax: 2,
  opciones: [opcion(1, "A", true), opcion(2, "B")],
  ...over,
})

const completo = (over: Partial<CuestionarioBorrador> = {}): CuestionarioBorrador => ({
  titulo: "El ciclo del agua",
  instrucciones: "Responda.",
  apertura: "2027-05-20T08:00",
  cierre: "2027-05-24T18:00",
  duracionMin: 30,
  intentosPermitidos: 2,
  orden: "Fijo",
  retroalimentacion: "Resultado y comentarios",
  preguntas: [unica()],
  ...over,
})

describe("validarConfiguracion", () => {
  it("acepta una configuración completa", () => {
    expect(validarConfiguracion(completo())).toEqual({})
  })

  it("marca los obligatorios vacíos", () => {
    const errores = validarConfiguracion(borradorVacio())
    expect(Object.keys(errores).sort((a, b) => a.localeCompare(b))).toEqual(["apertura", "cierre", "duracionMin", "instrucciones", "intentosPermitidos", "titulo"])
  })

  it("limita el título a 120 caracteres", () => {
    expect(validarConfiguracion(completo({ titulo: "a".repeat(121) })).titulo).toBeDefined()
    expect(validarConfiguracion(completo({ titulo: "a".repeat(120) })).titulo).toBeUndefined()
  })

  it("limita las instrucciones a 5000 caracteres", () => {
    expect(validarConfiguracion(completo({ instrucciones: "a".repeat(5001) })).instrucciones).toBeDefined()
  })

  it("acota duración (1-600) e intentos (1-10)", () => {
    expect(validarConfiguracion(completo({ duracionMin: 0 })).duracionMin).toBeDefined()
    expect(validarConfiguracion(completo({ duracionMin: 601 })).duracionMin).toBeDefined()
    expect(validarConfiguracion(completo({ duracionMin: 600 })).duracionMin).toBeUndefined()
    expect(validarConfiguracion(completo({ intentosPermitidos: 11 })).intentosPermitidos).toBeDefined()
    expect(validarConfiguracion(completo({ intentosPermitidos: 1 })).intentosPermitidos).toBeUndefined()
  })

  it("exige el cierre posterior a la apertura", () => {
    expect(validarConfiguracion(completo({ cierre: "2027-05-20T08:00" })).cierre).toBe("El cierre debe ser posterior a la apertura.")
    expect(validarConfiguracion(completo({ cierre: "2027-05-19T08:00" })).cierre).toBeDefined()
  })
})

describe("validarPregunta", () => {
  it("acepta una selección única con una correcta", () => {
    expect(validarPregunta(unica())).toEqual({ opcion: {} })
  })

  it("pide exactamente una correcta en única y verdadero o falso", () => {
    const sinCorrecta = unica({ opciones: [opcion(1, "A"), opcion(2, "B")] })
    expect(validarPregunta(sinCorrecta).opciones).toBeDefined()
    const dosCorrectas = unica({ opciones: [opcion(1, "A", true), opcion(2, "B", true)] })
    expect(validarPregunta(dosCorrectas).opciones).toBe("Marque exactamente una opción correcta.")
  })

  it("en múltiple admite un conjunto pero no ninguna", () => {
    const base = { tipo: TIPO_PREGUNTA.multiple }
    expect(validarPregunta(unica({ ...base, opciones: [opcion(1, "A", true), opcion(2, "B", true)] })).opciones).toBeUndefined()
    expect(validarPregunta(unica({ ...base, opciones: [opcion(1, "A"), opcion(2, "B")] })).opciones).toBe(
      "Marque al menos una opción correcta.",
    )
  })

  it("verdadero o falso lleva exactamente 2 opciones", () => {
    const tres = unica({ tipo: TIPO_PREGUNTA.verdaderoFalso, opciones: [opcion(1, "V", true), opcion(2, "F"), opcion(3, "X")] })
    expect(validarPregunta(tres).opciones).toBe("Verdadero o falso lleva exactamente 2 opciones.")
  })

  it("exige de 2 a 10 opciones de 1 a 500 caracteres", () => {
    expect(validarPregunta(unica({ opciones: [opcion(1, "A", true)] })).opciones).toBeDefined()
    const once = Array.from({ length: 11 }, (_, i) => opcion(i + 1, "x", i === 0))
    expect(validarPregunta(unica({ opciones: once })).opciones).toBeDefined()
    const larga = unica({ opciones: [opcion(1, "a".repeat(501), true), opcion(2, "B")] })
    expect(validarPregunta(larga).opcion[1]).toBeDefined()
    expect(validarPregunta(unica({ opciones: [opcion(1, " ", true), opcion(2, "B")] })).opcion[1]).toBeDefined()
  })

  it("abierta y archivo no llevan opciones", () => {
    expect(validarPregunta(unica({ tipo: TIPO_PREGUNTA.abierta, opciones: [] }))).toEqual({ opcion: {} })
    expect(validarPregunta(unica({ tipo: TIPO_PREGUNTA.archivo, opciones: [] }))).toEqual({ opcion: {} })
  })

  it("valida enunciado y puntaje (mayor que 0, un decimal)", () => {
    expect(validarPregunta(unica({ enunciado: "  " })).enunciado).toBeDefined()
    expect(validarPregunta(unica({ enunciado: "a".repeat(5001) })).enunciado).toBeDefined()
    expect(validarPregunta(unica({ puntajeMax: undefined })).puntajeMax).toBeDefined()
    expect(validarPregunta(unica({ puntajeMax: 0 })).puntajeMax).toBe("El puntaje máximo debe ser mayor que cero.")
    expect(validarPregunta(unica({ puntajeMax: 1.25 })).puntajeMax).toBe("El puntaje máximo admite un solo decimal.")
    expect(validarPregunta(unica({ puntajeMax: 0.5 })).puntajeMax).toBeUndefined()
  })
})

describe("totalPuntaje y parsePuntaje", () => {
  it("suma con un decimal", () => {
    expect(totalPuntaje([{ puntajeMax: 0.1 }, { puntajeMax: 0.2 }, { puntajeMax: undefined }])).toBe(0.3)
  })

  it("lee la coma decimal", () => {
    expect(parsePuntaje("4,5")).toBe(4.5)
    expect(parsePuntaje(" ")).toBeUndefined()
    expect(parsePuntaje("abc")).toBeUndefined()
  })
})

describe("faltantesCuestionario", () => {
  it("sin borrador pide configurarlo", () => {
    expect(faltantesCuestionario(undefined)).toHaveLength(1)
  })

  it("exige al menos una pregunta y revisa cada una", () => {
    expect(faltantesCuestionario(completo({ preguntas: [] }))).toEqual(["Agregue al menos una pregunta."])
    expect(faltantesCuestionario(completo({ preguntas: [unica(), unica({ enunciado: "" })] }))).toEqual(["Revise la pregunta 2."])
    expect(faltantesCuestionario(completo())).toEqual([])
  })
})

describe("formato de fechas y cuerpo del guardado", () => {
  it("muestra dd/MM/yyyy HH:mm", () => {
    expect(formatoFechaHora("2027-05-20T08:00:00")).toBe("20/05/2027 08:00")
    expect(formatoFechaHoraCorto("2027-05-20T08:00")).toBe("20/05 08:00")
    expect(formatoFechaHora("")).toBe("")
  })

  it("toGuardarInput completa los predeterminados y quita opciones de abierta", () => {
    const input = toGuardarInput(7, completo({ orden: "", retroalimentacion: "", preguntas: [unica({ tipo: TIPO_PREGUNTA.abierta })] }), {
      orden: "Fijo",
      retroalimentacion: "Resultado y comentarios",
    })
    expect(input.orden).toBe("Fijo")
    expect(input.retroalimentacion).toBe("Resultado y comentarios")
    expect(input.apertura).toBe("2027-05-20T08:00:00")
    expect(input.preguntas[0].opciones).toEqual([])
  })
})

describe("textoIntentosIniciados", () => {
  it("concuerda en singular y plural", () => {
    expect(textoIntentosIniciados(0)).toBe("Sin intentos iniciados")
    expect(textoIntentosIniciados(1)).toBe("1 intento iniciado")
    expect(textoIntentosIniciados(3)).toBe("3 intentos iniciados")
  })
})

describe("validarPuntajeVersion", () => {
  it("pide mayor que 0 y un solo decimal", () => {
    expect(validarPuntajeVersion("")).toBe("Debe ser mayor que 0")
    expect(validarPuntajeVersion("0")).toBe("Debe ser mayor que 0")
    expect(validarPuntajeVersion("1,25")).toBe("Use un solo decimal")
    expect(validarPuntajeVersion("1,5")).toBeNull()
  })
})
