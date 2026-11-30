import { QueryClient } from "@tanstack/react-query"
import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/offline/query-persister", async (orig) => ({ ...(await orig<object>()), initOfflinePersistence: async () => undefined }))

import { connectivityStore } from "@/lib/offline/connectivity"
import * as auth from "@/lib/auth"

afterEach(() => {
  vi.useRealTimers()
})

describe("guard de /login (tras cerrar sesión, sin red o con red intermitente)", () => {
  it("sin red muestra el login al instante, sin reintentos", async () => {
    const spy = vi.spyOn(connectivityStore, "getState").mockReturnValue({ ...connectivityStore.getState(), status: "offline" })
    const t0 = Date.now()
    expect(await auth.hasSessionForLogin(new QueryClient())).toBe(false)
    expect(Date.now() - t0).toBeLessThan(200)
    spy.mockRestore()
  })

  it("con un usuario en cache va al app; uno solo-offline no cuenta", async () => {
    const qc = new QueryClient()
    qc.setQueryData(auth.USER_QUERY_KEY, { email: "a" })
    expect(await auth.hasSessionForLogin(qc)).toBe(true)
    qc.setQueryData(auth.USER_QUERY_KEY, { email: "a", offline: true })
    expect(await auth.hasSessionForLogin(qc)).toBe(false)
  })

  it("si el servidor no responde, a los pocos segundos muestra el login (no queda pendiente)", async () => {
    vi.useFakeTimers()
    const qc = new QueryClient()
    vi.spyOn(qc, "fetchQuery").mockReturnValue(new Promise(() => {}) as never)
    const r = auth.hasSessionForLogin(qc)
    await vi.advanceTimersByTimeAsync(auth.LOGIN_SESSION_CHECK_MS + 10)
    expect(await r).toBe(false)
  })
})
