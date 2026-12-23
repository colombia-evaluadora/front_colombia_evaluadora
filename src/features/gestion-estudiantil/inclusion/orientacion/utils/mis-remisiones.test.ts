import { describe, expect, it } from "vitest"

import { estadosDeTipo, TIPOS_REMISION } from "@/features/gestion-estudiantil/inclusion/orientacion/utils/mis-remisiones"

describe("estadosDeTipo", () => {
  it("cada tipo ofrece solo sus estados", () => {
    expect(estadosDeTipo("REMISION_ORIENTACION").map((e) => e.value)).toEqual(["RECIBIDA", "ATENDIDA"])
    expect(estadosDeTipo("REPORTE_CONSUMO").map((e) => e.value)).toEqual(["PENDIENTE_REVISION", "RECIBIDO", "ATENDIDO"])
  })
  it("sin tipo los reúne todos, sin rótulos repetidos (el buscador los distingue por el texto)", () => {
    const todos = estadosDeTipo("")
    expect(todos).toHaveLength(10)
    expect(new Set(todos.map((e) => e.label)).size).toBe(10)
    expect(TIPOS_REMISION).toHaveLength(3)
  })
})
