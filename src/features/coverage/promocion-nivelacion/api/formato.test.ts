import { describe, expect, it } from "vitest"

import { formatoNota } from "@/features/coverage/promocion-nivelacion/api/formato"

describe("formatoNota", () => {
  it("un decimal y coma", () => {
    expect(formatoNota(5.2)).toBe("5,2")
    expect(formatoNota(0)).toBe("0,0")
  })

  it("sin nota muestra una raya", () => {
    expect(formatoNota(null)).toBe("—")
  })
})
