import { describe, expect, it } from "vitest"

import { formatoNotaUnDecimal, formatoPeso } from "@/features/planeador/lib/formato-resultados"

describe("formato de resultados", () => {
  it("nota con un decimal y coma", () => {
    expect(formatoNotaUnDecimal(8)).toBe("8,0")
    expect(formatoNotaUnDecimal(7.25)).toBe("7,3")
  })

  it("peso legible", () => {
    expect(formatoPeso(null)).toBe("")
    expect(formatoPeso(512)).toBe("512 B")
    expect(formatoPeso(655360)).toBe("640 KB")
    expect(formatoPeso(2.1 * 1024 * 1024)).toBe("2,1 MB")
  })
})
