import { setupServer } from "msw/node"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

import { sesionDelToken } from "@/lib/auth-mapper"
import { authHandlers } from "@/mocks/handlers/auth"

const server = setupServer(...authHandlers)
beforeAll(() => {
  vi.stubGlobal("location", new URL("http://localhost/"))
  server.listen({ onUnhandledRequest: "error" })
})
afterAll(() => {
  server.close()
  vi.unstubAllGlobals()
})

const post = (ruta: string, cookie?: string, body?: object) =>
  fetch(`http://localhost/api/auth/${ruta}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(cookie && { Cookie: `sso_refresh=${cookie}` }) },
    body: body && JSON.stringify(body),
    credentials: "include",
  })

describe("mock de POST /auth/perfil", () => {
  const cookie = "mock-refresh-docente-acudiente@example.com"

  it("responde los errores del contrato", async () => {
    expect((await post("perfil", undefined, { perfil: "ACUDIENTE" })).status).toBe(401)
    const invalido = await post("perfil", cookie, { perfil: "OTRO" })
    expect([invalido.status, await invalido.json()]).toEqual([400, { error: "perfil_invalido" }])
    const ajeno = await post("perfil", cookie, { perfil: "ESTUDIANTE" })
    expect([ajeno.status, await ajeno.json()]).toEqual([403, { error: "perfil_no_disponible" }])
  })

  it("devuelve prf y el refresh lo re-emite", async () => {
    const res = await post("perfil", cookie, { perfil: "ACUDIENTE" })
    expect(sesionDelToken((await res.json()).token)?.perfil).toBe("ACUDIENTE")
    const refresh = await post("refresh", `${cookie}|ACUDIENTE`)
    expect(sesionDelToken((await refresh.json()).token)?.perfil).toBe("ACUDIENTE")
  })
})
