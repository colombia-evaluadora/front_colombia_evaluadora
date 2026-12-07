import { describe, expect, it } from "vitest"

import {
  ROTULOS_POR_DEFECTO,
  armarRotulos,
  capitalizar,
  conArticulo,
  plural,
  pronombre,
  todosLos,
  conDemostrativo,
  conIndefinido,
  concordancia,
  deConArticulo,
  enMinuscula,
} from "./rotulos-texto"

describe("rotulos-texto", () => {
  it("concuerda el artículo con el rótulo", () => {
    expect(conArticulo("Actividad")).toBe("la actividad")
    expect(conArticulo("Proyecto pedagógico")).toBe("el proyecto pedagógico")
    expect(deConArticulo("Proyecto")).toBe("del proyecto")
    expect(deConArticulo("Experiencia")).toBe("de la experiencia")
    expect(conIndefinido("Proyecto")).toBe("un proyecto")
    expect(conDemostrativo("Actividad")).toBe("esta actividad")
    expect(concordancia("Proyecto")).toBe("o")
    expect(concordancia("Actividad")).toBe("a")
  })

  it("pluraliza y arma pronombres y cuantificadores", () => {
    expect(plural("Experiencia de aprendizaje")).toBe("experiencias de aprendizaje")
    expect(pronombre("Actividad")).toBe("la")
    expect(pronombre("Proyecto")).toBe("lo")
    expect(todosLos("Actividad")).toBe("todas las actividades")
    expect(todosLos("Proyecto")).toBe("todos los proyectos")
    expect(capitalizar("evidencias")).toBe("Evidencias")
  })

  it("pone la inicial en minúscula sin tocar el resto", () => {
    expect(enMinuscula("Unidad temática")).toBe("unidad temática")
  })

  it("cae a los valores por defecto", () => {
    expect(armarRotulos({})).toEqual(ROTULOS_POR_DEFECTO)
    expect(armarRotulos({ actividad: "Experiencia", area: null }).actividad).toBe("Experiencia")
    expect(armarRotulos({ area: "Dimensiones" }).area).toBe("Dimensiones")
  })
})
