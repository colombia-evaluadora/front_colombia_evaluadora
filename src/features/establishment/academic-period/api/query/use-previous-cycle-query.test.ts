import { setupServer } from "msw/node"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("@/config/env", () => ({
  env: {
    API_URL: "http://localhost/api",
    ENABLE_API_MOCKING: false,
    APP_URL: "http://localhost",
    NAME: "TEST",
    GEOCODER_URL: "https://nominatim.openstreetmap.org/search",
  },
}))
// El interceptor de axios lee `window.location`; en node no existe.
// Los handlers usan rutas relativas ("/api/..."): MSW las resuelve contra este origen.
vi.stubGlobal("location", new URL("http://localhost/app"))
vi.stubGlobal("window", { location: { pathname: "/app", href: "http://localhost/app" } })
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const { api } = await import("@/lib/api-client")
const { academicPeriodsHandlers } = await import("@/mocks/handlers/academic-period/academic-periods")
const { academicPeriodsDb } = await import("@/mocks/db/academic-period/academic-periods")
const { fetchPreviousCycle } = await import(
  "@/features/establishment/academic-period/api/query/use-previous-cycle-query"
)

api.defaults.baseURL = "http://localhost/api"
const server = setupServer(...academicPeriodsHandlers)

beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())

// Sede del período 4 sembrado (IE Central · 2027 · Mañana · Semestral · C1; el 5 es su C2).
const sedeId = academicPeriodsDb.find((p) => p.id === 4)!.sedeId
const base = { sedeId, jornadaId: 1, startDate: "2027-07-01", modality: "SEMESTRAL" as const }

describe("ciclo anterior (Regla 96)", () => {
  it("encuentra el ciclo 1 al crear el ciclo 2", async () => {
    const previous = await fetchPreviousCycle({ ...base, cycle: 2 })
    expect(previous?.id).toBe(4)
  })

  it("no hay ciclo anterior si falta el ciclo inmediatamente previo", async () => {
    expect(await fetchPreviousCycle({ ...base, cycle: 4 })).toBeNull()
  })

  it("no cruza modalidades ni años", async () => {
    expect(await fetchPreviousCycle({ ...base, modality: "BIMESTRAL", cycle: 2 })).toBeNull()
    expect(await fetchPreviousCycle({ ...base, startDate: "2028-07-03", cycle: 2 })).toBeNull()
  })
})
