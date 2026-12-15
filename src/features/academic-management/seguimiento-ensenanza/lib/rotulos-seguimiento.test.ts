import { describe, expect, it } from "vitest"

import {
  ayudaResultados,
  desdeElCierre,
  etiquetaFilaAgenda,
  pluralComunDeAgenda,
  rotuloComun,
  vacioAgenda,
} from "@/features/academic-management/seguimiento-ensenanza/lib/rotulos-seguimiento"

const actividad = { singular: "Actividad", plural: "Actividades" }
const experiencia = { singular: "Experiencia", plural: "Experiencias" }
const sinRotulo = { singular: null, plural: null }

describe("rotuloComun", () => {
  it("devuelve el par cuando todas las filas lo comparten", () => {
    expect(rotuloComun([actividad, actividad])).toEqual(actividad)
  })

  it("no nombra con pares distintos", () => {
    expect(rotuloComun([actividad, experiencia])).toBeUndefined()
  })

  it("no nombra si alguna fila no tiene rótulo", () => {
    expect(rotuloComun([actividad, sinRotulo])).toBeUndefined()
    expect(rotuloComun([sinRotulo])).toBeUndefined()
  })

  it("no nombra sin filas", () => {
    expect(rotuloComun([])).toBeUndefined()
  })
})

describe("ayudaResultados", () => {
  it("nombra la ejecución en minúscula y plural", () => {
    expect(ayudaResultados(experiencia)).toBe(
      "Porcentaje de los resultados esperados de sus experiencias ya cerradas que ya tienen registro.",
    )
  })

  it("sin rótulo común no nombra la ejecución", () => {
    expect(ayudaResultados(undefined)).toBe(
      "Porcentaje de los resultados esperados que ya tienen registro, sobre lo ya cerrado.",
    )
  })
})

describe("desdeElCierre", () => {
  it("concuerda el artículo o no nombra la ejecución", () => {
    expect(desdeElCierre(experiencia)).toBe("la fecha de cierre de la experiencia")
    expect(desdeElCierre(undefined)).toBe("la fecha de cierre")
  })
})

describe("agenda", () => {
  it("un solo rótulo en el rango: su plural en minúscula", () => {
    expect(pluralComunDeAgenda(["Experiencia", "Experiencia"])).toBe("experiencias")
  })

  it("varios rótulos o ninguno: sin nombrar", () => {
    expect(pluralComunDeAgenda(["Actividad", "Experiencia"])).toBeUndefined()
    expect(pluralComunDeAgenda([])).toBeUndefined()
    expect(pluralComunDeAgenda([null])).toBeUndefined()
  })

  it("rotula la fila y el estado vacío con o sin nombre", () => {
    expect(etiquetaFilaAgenda("experiencias")).toBe("Experiencias")
    expect(etiquetaFilaAgenda(undefined)).toBe("Programación")
    expect(vacioAgenda("experiencias")).toBe("No tiene experiencias ni clases en estas fechas.")
    expect(vacioAgenda(undefined)).toBe("No tiene programación ni clases en estas fechas.")
  })
})
