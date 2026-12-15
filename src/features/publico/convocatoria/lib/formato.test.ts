import { describe, expect, it } from "vitest"

import { formatoFecha, formatoRango, formatoVotos, iniciales } from "@/features/publico/convocatoria/lib/formato"

describe("convocatoria pública: formato", () => {
  it("usa coma decimal y fecha dd/MM/yyyy", () => {
    expect(formatoVotos(150, 48.1)).toBe("150 (48,1 %)")
    expect(formatoFecha("2026-12-20")).toBe("20/12/2026")
  })

  it("saca iniciales de dos palabras", () => {
    expect(iniciales("sara gil ruiz")).toBe("SG")
  })

  it("muestra fecha, rango de fechas y horario de votación", () => {
    expect(formatoRango("2027-05-03", null)).toBe("03/05/2027")
    expect(formatoRango("2027-05-10", "2027-05-14")).toBe("10/05/2027 – 14/05/2027")
    expect(formatoRango("2027-05-27T07:00", "2027-05-27T15:00")).toBe("27/05/2027 · 7:00 a. m. – 3:00 p. m.")
    expect(formatoRango("2027-05-27T12:00", "2027-05-28T00:30")).toBe("27/05/2027 · 12:00 p. m. – 28/05/2027 · 12:30 a. m.")
  })
})
