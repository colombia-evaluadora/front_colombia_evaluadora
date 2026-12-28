import { describe, expect, it } from "vitest"

import type { CuestionarioEstudiante, PreguntaIntento } from "@/features/comunicaciones/cuestionario/api/types"
import { accionInicio, errorDeArchivo, formatoReloj, sinResponder } from "@/features/comunicaciones/cuestionario/lib/intento"

const base = {
  estado: "DISPONIBLE",
  intentosPermitidos: 2,
  intentosUsados: 1,
  intentoEnCurso: null,
} as CuestionarioEstudiante

const pregunta = (p: Partial<PreguntaIntento>) =>
  ({ pkPregunta: 1, tipo: "Respuesta abierta", enunciado: "", puntajeMax: 1, opciones: [], respuestaOpciones: null, respuestaTexto: null, ...p }) as PreguntaIntento

describe("accionInicio", () => {
  it("con un intento en curso solo se reanuda", () => {
    expect(accionInicio({ ...base, intentoEnCurso: 7, intentosUsados: 2 })).toBe("REANUDAR")
  })
  it("ofrece nuevo intento mientras queden", () => {
    expect(accionInicio(base)).toBe("NUEVO")
  })
  it("sin intentos o cerrado no ofrece nada", () => {
    expect(accionInicio({ ...base, intentosUsados: 2 })).toBeNull()
    expect(accionInicio({ ...base, estado: "CERRADO" })).toBeNull()
  })
  it("publicado el resultado no hay intentos nuevos aunque queden sin usar", () => {
    expect(accionInicio({ ...base, oportunidadesCerradas: true })).toBeNull()
  })
})

describe("adjuntos", () => {
  it("admite 3 archivos de 10 MB en los formatos acordados", () => {
    expect(errorDeArchivo({ name: "a.PDF", size: 10 * 1024 * 1024 }, 2)).toBeNull()
    expect(errorDeArchivo({ name: "a.pdf", size: 10 * 1024 * 1024 + 1 }, 0)).toMatch("10 MB")
    expect(errorDeArchivo({ name: "a.exe", size: 1 }, 0)).toMatch("Formato")
    expect(errorDeArchivo({ name: "a.pdf", size: 1 }, 3)).toMatch("hasta 3")
  })
  it("una pregunta con archivo cuenta como respondida", () => {
    expect(sinResponder([pregunta({ tipo: "Archivo", archivos: [{ pkTarchivo: 1, nombre: "a.pdf" }] })])).toEqual([])
  })
})

describe("sinResponder", () => {
  it("lista las preguntas vacías", () => {
    const ps = [pregunta({ respuestaTexto: "Hola" }), pregunta({ respuestaTexto: "  " }), pregunta({ respuestaOpciones: [3] })]
    expect(sinResponder(ps)).toEqual([2])
  })
})

describe("formatoReloj", () => {
  it("formatea minutos y horas", () => {
    expect(formatoReloj(1122)).toBe("18:42")
    expect(formatoReloj(3725)).toBe("1:02:05")
    expect(formatoReloj(-4)).toBe("00:00")
  })
})
