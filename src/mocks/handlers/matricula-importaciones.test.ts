import { setupServer } from "msw/node"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

vi.mock("@/config/env", () => ({
  env: {
    API_URL: "http://localhost/api",
    ENABLE_API_MOCKING: false,
    APP_URL: "http://localhost",
    NAME: "TEST",
  },
}))
vi.stubGlobal("window", { location: { pathname: "/app", href: "/app" } })
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const { api, setAuthToken } = await import("@/lib/api-client")
const { authUsers, createMockAccessToken } = await import("@/mocks/db/auth")
const { evalCol } = await import("@/lib/eval-col-client")
const { postMultipart } = await import("@/lib/files")
const { importacionesHandlers } = await import("@/mocks/handlers/matricula-importaciones")
type Validacion = import("@/features/coverage/matricula/api/importaciones").Validacion
type Importacion = import("@/features/coverage/matricula/api/importaciones").Importacion

api.defaults.baseURL = "http://localhost/api"
const server = setupServer(...importacionesHandlers)
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())

const BASE = "/cobertura-academica/matricula/importaciones"
const status = (e: unknown) => (e as { response?: { status?: number } }).response?.status
const archivo = (nombre: string) => new File(["a;b\n1;2\n"], nombre)
const validar = async (tipo: string, nombre: string, periodo: string | null = "2027-ANUAL-1") =>
  (
    await postMultipart<{ rows: { datos: Validacion }[] }>(
      `/eval-col${BASE}/validar`,
      { TIPO: tipo, PERIODO: periodo },
      { ARCHIVO: archivo(nombre) },
    )
  ).rows[0].datos
const comoUsuario = (email: string) =>
  setAuthToken(createMockAccessToken(authUsers.find((u) => u.email === email)!))
const lista = async () => (await evalCol.getRow<{ datos: Importacion[] }>(BASE)).datos

describe("mock de Importaciones de matrícula", () => {
  it("valida matrículas sin guardar y confirma con las decisiones", async () => {
    const antes = (await lista()).length
    const v = await validar("MATRICULAS", "matriculas.xlsx")
    expect(v.resumen.NUEVO).toBeGreaterThan(0)
    expect(v.diferencias.length).toBeGreaterThan(0)
    expect((await lista()).length).toBe(antes)
    const r = (
      await evalCol.postRow<{ datos: { creadas: number; rechazadas: number } }>(`${BASE}/${v.id}/confirmar`, {
        DIFERENCIAS_ARCHIVO: JSON.stringify([v.diferencias[0].id]),
      })
    ).datos
    expect(r.creadas).toBe(v.resumen.NUEVO)
    expect(r.rechazadas).toBe(v.resumen.CON_ERROR)
    expect((await lista())[0].tipo).toBe("MATRICULAS")
  })

  it("rechaza sin período, con otra extensión o sin la columna obligatoria", async () => {
    expect(status(await validar("MATRICULAS", "a.xlsx", null).catch((e) => e))).toBe(400)
    expect(status(await validar("MATRICULAS", "a.pdf").catch((e) => e))).toBe(400)
    expect(status(await validar("MATRICULAS", "sin-documento.xlsx").catch((e) => e))).toBe(400)
  })

  it("barreras para el rol territorial: sin condición, diferencias ni columnas ignoradas, solo errores", async () => {
    comoUsuario("territorial@example.com")
    try {
      const v = await validar("BARRERAS", "barreras.xlsx")
      expect(v.veSensible).toBe(false)
      expect(v.diferencias).toEqual([])
      expect(v.columnasIgnoradas).toEqual([])
      expect(v.filas.every((f) => f.resultado === "CON_ERROR" && f.condicion === undefined)).toBe(true)
      expect((await lista()).some((i) => i.tipo === "SIMAT")).toBe(true)
    } finally {
      setAuthToken(null)
    }
    expect((await validar("BARRERAS", "barreras.xlsx")).veSensible).toBe(true)
  })

  it("acepta el .txt que descarga el SIMAT", async () => {
    expect((await validar("SIMAT", "simat.txt", null)).tipo).toBe("SIMAT")
  })

  it("plantilla y errores llegan como datos para armar el .csv", async () => {
    const p = (await evalCol.getRow<{ datos: { archivo: string; columnas: string[] } }>(`${BASE}/plantilla/MATRICULAS`)).datos
    expect(p.columnas).toContain("NUMERO DE DOCUMENTO")
    const e = (await evalCol.getRow<{ datos: { motivo: string }[] }>(`${BASE}/1/errores`)).datos
    expect(e[0].motivo).toBeTruthy()
  })

  it("SIMAT sin período: compara y no crea matrículas", async () => {
    const v = await validar("SIMAT", "simat.xlsx", null)
    expect(v.resumen.CONCUERDA).toBeGreaterThan(0)
    const r = (await evalCol.postRow<{ datos: { creadas: number } }>(`${BASE}/${v.id}/confirmar`, {})).datos
    expect(r.creadas).toBe(0)
    comoUsuario("territorial@example.com")
    expect((await lista())[0]).toMatchObject({ tipo: "SIMAT", creadas: null, actualizadas: null })
    setAuthToken(null)
  })
})
