import { describe, expect, it } from "vitest"

import { letraCalendario } from "@/features/evaluacion-desempeno/hooks/use-lista"

describe("letraCalendario", () => {
  it("deja solo la letra, como la compara el back", () => {
    expect(letraCalendario("Calendario A")).toBe("A")
    expect(letraCalendario("CALENDARIO B")).toBe("B")
    expect(letraCalendario(" A ")).toBe("A")
  })
})
