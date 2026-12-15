import { describe, expect, it } from "vitest"

import { diaCorto, fechaCorta } from "@/features/academic-management/reports/utils/fecha-corta"

describe("fechas de informes", () => {
  it("un DATE en medianoche UTC no se corre al día anterior", () => {
    expect(diaCorto("2026-09-01T00:00:00.000Z")).toBe("01/09/2026")
  })

  it("sin fecha o con texto inválido devuelve null", () => {
    expect(diaCorto(null)).toBeNull()
    expect(fechaCorta("x")).toBeNull()
  })
})
