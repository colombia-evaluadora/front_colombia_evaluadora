import { describe, expect, it } from "vitest"

import type { FilaValidacion } from "@/features/coverage/matricula/api/importaciones"
import { filtrarValidacion } from "@/features/coverage/matricula/lib/filtrar-validacion"

const fila = (documento: string, estudiante: string, resultado: FilaValidacion["resultado"]): FilaValidacion => ({
  fila: 1,
  documento,
  estudiante,
  resultado,
  detalle: null,
  advertencia: null,
})

const filas = [
  fila("1098765432", "Ana Sofía Pérez", "CONCUERDA"),
  fila("1101234567", "Valentina Mora", "DISCORDANTE"),
  fila("1098765510", "Laura Gil", "SOLO_SIMAT"),
]

describe("filtrarValidacion (C.1.IMP.11)", () => {
  it("sin filtros devuelve todas", () => {
    expect(filtrarValidacion(filas, { texto: "", resultado: "" })).toHaveLength(3)
  })

  it("filtra por resultado", () => {
    expect(filtrarValidacion(filas, { texto: "", resultado: "DISCORDANTE" }).map((f) => f.documento)).toEqual([
      "1101234567",
    ])
  })

  it("busca por documento o por estudiante sin tildes ni mayúsculas", () => {
    expect(filtrarValidacion(filas, { texto: "perez", resultado: "" }).map((f) => f.documento)).toEqual(["1098765432"])
    expect(filtrarValidacion(filas, { texto: "109876", resultado: "" })).toHaveLength(2)
  })

  it("combina resultado y texto", () => {
    expect(filtrarValidacion(filas, { texto: "109876", resultado: "SOLO_SIMAT" }).map((f) => f.estudiante)).toEqual([
      "Laura Gil",
    ])
  })
})
