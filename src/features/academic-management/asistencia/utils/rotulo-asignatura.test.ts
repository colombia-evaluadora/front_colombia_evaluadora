import { describe, expect, it } from "vitest"

import {
  articuloRotulo,
  textoElijaGrupoYArea,
} from "@/features/academic-management/asistencia/utils/rotulo-asignatura"

describe("articuloRotulo", () => {
  it.each([
    ["Asignatura", "la"],
    ["Dimensión", "la"],
    ["Campo", "el"],
    ["Área", "el"],
    ["Campo de formación", "el"],
  ])("%s lleva «%s»", (rotulo, articulo) => {
    expect(articuloRotulo(rotulo)).toBe(articulo)
  })
})

describe("textoElijaGrupoYArea", () => {
  it("conserva la mayúscula del rótulo", () => {
    expect(textoElijaGrupoYArea("Asignatura")).toBe("Elija el Grado/Grupo y la Asignatura para ver la asistencia.")
    expect(textoElijaGrupoYArea("Área")).toBe("Elija el Grado/Grupo y el Área para ver la asistencia.")
  })
})
