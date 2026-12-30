import { describe, expect, it } from "vitest"

import { formatCantidad, formatCelda, formatCifra, formatPorcentaje } from "@/features/inicio/lib/formato"

const cifra = (valor: number, unidad: "PORCENTAJE" | "CANTIDAD" | "DIAS" | "PROMEDIO", mensaje: string | null = null) =>
  formatCifra({ valor, unidad, texto: null, mensaje })

describe("cifras del Inicio", () => {
  it("la cifra de la tarjeta lleva siempre un decimal en porcentajes y promedios", () => {
    expect(cifra(75, "PORCENTAJE")).toBe("75,0 %")
    expect(cifra(88.6, "PORCENTAJE")).toBe("88,6 %")
    expect(cifra(4, "PROMEDIO")).toBe("4,0")
    expect(cifra(3.8, "PROMEDIO")).toBe("3,8")
  })

  it("las barras con porcentaje entero van sin decimal y ninguna cantidad pierde los suyos", () => {
    expect(formatPorcentaje(82)).toBe("82 %")
    expect(formatCantidad(4.1)).toBe("4,1")
    expect(formatCantidad(1170)).toBe("1.170")
  })

  it("no repite «días» si el mensaje ya empieza por ahí", () => {
    expect(cifra(12, "DIAS", "días hábiles para cerrar el Período 2")).toBe("12")
    expect(cifra(1, "DIAS")).toBe("1 día")
  })

  it("las celdas de porcentaje llevan un decimal y el % no se separa del número", () => {
    expect(formatCelda(100, true)).toBe("100,0\u00a0%")
    expect(formatCelda(73.3, true)).toBe("73,3\u00a0%")
    expect(formatCelda(null, true)).toBe("—")
  })
})
