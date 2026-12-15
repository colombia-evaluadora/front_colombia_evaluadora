import { describe, expect, it } from "vitest"

import { formatoFecha, formatoVotos, iniciales, plazoVigente } from "@/features/publico/convocatoria/lib/formato"

describe("convocatoria pública: formato", () => {
  it("usa coma decimal y fecha dd/MM/yyyy", () => {
    expect(formatoVotos(150, 48.1)).toBe("150 (48,1 %)")
    expect(formatoFecha("2026-12-20")).toBe("20/12/2026")
  })

  it("saca iniciales de dos palabras", () => {
    expect(iniciales("sara gil ruiz")).toBe("SG")
  })

  it("el plazo corre hasta el final del día", () => {
    expect(plazoVigente("2026-12-20", new Date("2026-12-20T18:00:00"))).toBe(true)
    expect(plazoVigente("2026-12-20", new Date("2026-12-21T00:01:00"))).toBe(false)
    expect(plazoVigente(null)).toBe(false)
  })
})
