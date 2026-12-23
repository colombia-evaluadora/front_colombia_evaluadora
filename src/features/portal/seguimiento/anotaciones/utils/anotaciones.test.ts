import { describe, expect, it } from "vitest"

import {
  chipsAnotacion,
  ETIQUETA_SITUACION,
  tituloAnotacion,
} from "@/features/portal/seguimiento/anotaciones/utils/anotaciones"

describe("chipsAnotacion", () => {
  it("positiva", () =>
    expect(chipsAnotacion({ valoracion: "POSITIVO", situacion: null }).map((c) => c.etiqueta)).toEqual(["Positivo"]))
  it("negativa Tipo II lleva los dos chips", () =>
    expect(chipsAnotacion({ valoracion: "NEGATIVO", situacion: "TIPO_II" }).map((c) => c.etiqueta)).toEqual([
      "Negativo",
      "Tipo II",
    ]))
  it("Tipo I no se informa", () => expect(chipsAnotacion({ valoracion: "NEGATIVO", situacion: "TIPO_I" })).toHaveLength(1))
  it("reconocimiento sin chips", () => expect(chipsAnotacion({ valoracion: null, situacion: null })).toEqual([]))
})

describe("ETIQUETA_SITUACION", () => {
  it("escribe los numerales romanos en mayúscula", () =>
    expect(ETIQUETA_SITUACION).toEqual({ TIPO_I: "Tipo I", TIPO_II: "Tipo II", TIPO_III: "Tipo III" }))
  it("Tipo III lleva chip", () =>
    expect(chipsAnotacion({ valoracion: null, situacion: "TIPO_III" }).map((c) => c.etiqueta)).toEqual(["Tipo III"]))
})

describe("tituloAnotacion", () => {
  it("con código", () => expect(tituloAnotacion({ codigo: "N07", titulo: "Agresión verbal" })).toBe("N07 Agresión verbal"))
  it("sin código", () => expect(tituloAnotacion({ codigo: null, titulo: "Izada de bandera" })).toBe("Izada de bandera"))
})
