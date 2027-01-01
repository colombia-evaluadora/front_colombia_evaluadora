import { describe, expect, it } from "vitest"

import { fechaDocumento } from "@/features/configuracion-reportes/lib/formato"

describe("fechaDocumento", () => {
  it("da dd/mm/aaaa con la fecha del back", () => {
    expect(fechaDocumento("2027-10-12T09:30:00")).toBe("12/10/2027")
    expect(fechaDocumento("2027-01-20")).toBe("20/01/2027")
  })

  it("el día es el de Colombia: a las 02:00 UTC todavía es la víspera", () => {
    expect(fechaDocumento("2027-01-01T02:00:00")).toBe("31/12/2026")
  })

  it("sin fecha (documento Base) muestra «—»", () => {
    expect(fechaDocumento(null)).toBe("—")
    expect(fechaDocumento("")).toBe("—")
  })
})
