import { describe, expect, it } from "vitest"

import { herramientasParaGuardar } from "@/features/comunicaciones/espacios/lib/herramientas-espacio"

const disponibles = [
  { codigo: "CHAT" as const, nombre: "Chat" },
  { codigo: "FORO" as const, nombre: "Foro" },
  { codigo: "DOCUMENTOS" as const, nombre: "Documentos colaborativos" },
]

describe("herramientasParaGuardar", () => {
  it("conserva las externas con proveedor, en el orden marcado", () => {
    expect(herramientasParaGuardar(["DOCUMENTOS", "CHAT"], disponibles)).toEqual(["DOCUMENTOS", "CHAT"])
  })

  it("quita las externas que perdieron su proveedor (Regla 57)", () => {
    expect(herramientasParaGuardar(["CHAT", "PIZARRA", "SESIONES"], disponibles)).toEqual(["CHAT"])
  })

  it("sin disponibles no manda nada", () => {
    expect(herramientasParaGuardar(["CHAT"], null)).toEqual([])
  })
})
