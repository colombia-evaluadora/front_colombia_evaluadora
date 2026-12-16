import { describe, expect, it } from "vitest"

import { claveConsulta, seccionPortal } from "@/features/portal/lib/seccion-portal"

describe("seccionPortal", () => {
  it("toma el primer segmento del portal y nada fuera de él", () => {
    expect(seccionPortal("/app/portal/prematricula")).toBe("prematricula")
    expect(seccionPortal("/app/portal/informes/12")).toBe("informes")
    expect(seccionPortal("/app/portal/")).toBeNull()
    expect(seccionPortal("/app/inicio")).toBeNull()
    expect(seccionPortal("/app/portales/x")).toBeNull()
  })

  it("la clave cambia con el estudiante, la sección y el día", () => {
    const hoy = new Date(2026, 11, 16)
    const base = claveConsulta(1, "agenda", hoy)
    expect(base).toBe("1|agenda|2026-12-16")
    expect(claveConsulta(2, "agenda", hoy)).not.toBe(base)
    expect(claveConsulta(1, "horario", hoy)).not.toBe(base)
    expect(claveConsulta(1, "agenda", new Date(2026, 11, 17))).not.toBe(base)
  })
})
