import { describe, expect, it } from "vitest"

import {
  AVISO_MS,
  INACTIVIDAD_MS,
  calcularFase,
  mensajeInactividad,
} from "@/components/layout/aviso-inactividad-estado"

describe("calcularFase", () => {
  const base = 1_000_000

  it("activo mientras faltan más de 2 minutos", () => {
    expect(calcularFase(base + 10_000, base).fase).toBe("activo")
    expect(calcularFase(base + INACTIVIDAD_MS - AVISO_MS - 1, base).fase).toBe("activo")
  })

  it("aviso en los últimos 2 minutos, con el tiempo restante", () => {
    const r = calcularFase(base + INACTIVIDAD_MS - AVISO_MS, base)
    expect(r).toEqual({ fase: "aviso", restanteMs: AVISO_MS })
    expect(calcularFase(base + INACTIVIDAD_MS - 1, base).fase).toBe("aviso")
  })

  it("expirado al cumplir 30 minutos (o más, p. ej. tras suspender el equipo)", () => {
    expect(calcularFase(base + INACTIVIDAD_MS, base)).toEqual({ fase: "expirado", restanteMs: 0 })
    expect(calcularFase(base + 5 * INACTIVIDAD_MS, base).fase).toBe("expirado")
  })

  it("una actividad en el futuro (reloj de otra pestaña) no da negativo", () => {
    expect(calcularFase(base, base + 5_000)).toEqual({ fase: "activo", restanteMs: INACTIVIDAD_MS })
  })
})

describe("mensajeInactividad", () => {
  it("usa el texto de la regla 27", () => {
    expect(mensajeInactividad(AVISO_MS)).toBe(
      "Su sesión se cerrará en 2 minutos por inactividad. Lo que no haya guardado se perderá.",
    )
    expect(mensajeInactividad(61_000)).toContain("en 2 minutos")
    expect(mensajeInactividad(60_000)).toContain("en 1 minuto por")
    expect(mensajeInactividad(400)).toContain("en 1 minuto por")
  })
})
