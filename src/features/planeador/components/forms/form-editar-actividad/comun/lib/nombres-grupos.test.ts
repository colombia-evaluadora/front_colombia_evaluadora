import { describe, expect, it } from "vitest"

import { nombresGrupos } from "./nombres-grupos"

describe("nombresGrupos", () => {
  it("une según la cantidad", () => {
    expect(nombresGrupos([])).toBe("")
    expect(nombresGrupos([{ grupo: "A" }])).toBe("A")
    expect(nombresGrupos([{ grupo: "A" }, { grupo: "B" }])).toBe("A y B")
    expect(nombresGrupos([{ grupo: "A" }, { grupo: "B" }, { grupo: "C" }])).toBe("A, B y C")
  })
})
