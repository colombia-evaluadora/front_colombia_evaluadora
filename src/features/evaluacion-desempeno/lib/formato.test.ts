import { describe, expect, it } from "vitest"

import { decimales } from "@/features/evaluacion-desempeno/lib/formato"

describe("decimales", () => {
  it("redondea el medio hacia arriba aunque el número no sea exacto en binario", () => {
    expect([55.15, 87.35, 88.33, 60.45, 1.005].map((v) => decimales(v, 1))).toEqual(["55,2", "87,4", "88,3", "60,5", "1,0"])
    expect([1.005, 86.775, 54.8].map((v) => decimales(v))).toEqual(["1,01", "86,78", "54,80"])
  })

  it("sin valor muestra una raya", () => {
    expect([null, undefined, Number.NaN].map((v) => decimales(v))).toEqual(["—", "—", "—"])
  })
})
