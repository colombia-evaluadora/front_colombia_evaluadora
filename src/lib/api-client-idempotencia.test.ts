import { AxiosHeaders, type InternalAxiosRequestConfig } from "axios"
import { describe, expect, it } from "vitest"

import { idempotencyKeyInterceptor } from "@/lib/api-client"

const cfg = (method: string, url: string, data: unknown, base?: string) =>
  idempotencyKeyInterceptor({ method, url, data, headers: new AxiosHeaders(), idempotencyBase: base } as InternalAxiosRequestConfig)

describe("Idempotency-Key por request dentro de una op de la outbox", () => {
  it("la misma op y el mismo request dan la misma clave (el reintento la repite)", () => {
    expect(cfg("post", "/a", { x: 1 }, "op1").headers["Idempotency-Key"]).toBe(cfg("post", "/a", { x: 1 }, "op1").headers["Idempotency-Key"])
  })

  it("dos pasos distintos de la op nunca comparten clave", () => {
    const a = cfg("post", "/casos/1/estudiantes", { m: 1 }, "op1").headers["Idempotency-Key"]
    const b = cfg("post", "/casos/1/estudiantes", { m: 2 }, "op1").headers["Idempotency-Key"]
    const c = cfg("put", "/casos/1", { m: 1 }, "op1").headers["Idempotency-Key"]
    expect(new Set([a, b, c]).size).toBe(3)
    expect(String(a).startsWith("op1:")).toBe(true)
  })
})
