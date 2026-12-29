import { describe, expect, it } from "vitest"

import { pasoNumero } from "@/lib/paso-numero"

describe("pasoNumero", () => {
  it("sube y baja de a uno", () => {
    expect(pasoNumero("80", 1)).toBe("81")
    expect(pasoNumero("80", -1)).toBe("79")
  })
  it("vacío cuenta como 0 y no baja del mínimo", () => {
    expect(pasoNumero("", 1)).toBe("1")
    expect(pasoNumero("", -1)).toBe("0")
  })
  it("no pasa del máximo", () => {
    expect(pasoNumero("100", 1, { max: 100 })).toBe("100")
  })
  it("conserva el decimal con coma", () => {
    expect(pasoNumero("70,5", 1)).toBe("71,5")
  })
})
