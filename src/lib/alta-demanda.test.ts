import { AxiosError, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"

import { AltaDemandaError, esAltaDemanda } from "@/lib/alta-demanda"

const axiosError = (status: number, data: unknown = {}) =>
  new AxiosError("x", undefined, undefined, undefined, { status, data } as AxiosResponse)

describe("esAltaDemanda", () => {
  it("reconoce el límite de ritmo y el servicio saturado", () => {
    expect(esAltaDemanda(axiosError(429))).toBe(true)
    expect(esAltaDemanda(axiosError(503))).toBe(true)
    expect(esAltaDemanda(new AltaDemandaError())).toBe(true)
  })

  it("no confunde la cuenta bloqueada ni otros errores", () => {
    expect(esAltaDemanda(axiosError(429, { error: "too_many_attempts" }))).toBe(false)
    expect(esAltaDemanda(axiosError(400))).toBe(false)
    expect(esAltaDemanda(new Error("x"))).toBe(false)
    expect(esAltaDemanda(null)).toBe(false)
  })
})
