import { describe, expect, it } from "vitest"

import { sinHoraEnFechas } from "@/features/evaluacion-desempeno/api/fechas"
import { validarPeriodos } from "@/features/evaluacion-desempeno/lib/participantes"

describe("sinHoraEnFechas", () => {
  it("quita la hora a los DATE, también anidados, y respeta lo demás", () => {
    const fila = { hoy: "2026-12-21T00:00:00.000Z", etapas: [{ fin: "2026-12-22" }], creada: "2026-12-21T14:30:00.000Z", nota: null, n: 3 }
    expect(sinHoraEnFechas(fila)).toEqual({ ...fila, hoy: "2026-12-21" })
  })

  it("admite como límite el primer día del año escolar", () => {
    const rango = sinHoraEnFechas({ desde: "2026-12-10T00:00:00.000Z", hasta: "2027-11-30T00:00:00.000Z" })
    expect(validarPeriodos([{ inicio: "2026-12-10", fin: "2027-11-30", tipo: "DOCENTE" }], rango)).toEqual([{}])
  })
})
