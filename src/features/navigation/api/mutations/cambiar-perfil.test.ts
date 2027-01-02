import { QueryClient, QueryObserver } from "@tanstack/react-query"
import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

const location = { pathname: "/app/inicio", href: "/app/inicio" }
vi.stubGlobal("window", { location })
const { avisoError, avisoInfo, reconnect } = vi.hoisted(() => ({
  avisoError: vi.fn(),
  avisoInfo: vi.fn(),
  reconnect: vi.fn(),
}))
vi.mock("@/lib/avisar", () => ({
  avisarErrorGeneral: avisoError,
  avisar: (mensaje: string, { variant }: { variant: string }) => (variant === "error" ? avisoError : avisoInfo)(mensaje),
}))
vi.mock("@/lib/realtime", () => ({ reconnectRealtime: reconnect, stopRealtime: vi.fn() }))

const { api, setAuthToken, getAuthToken, refreshAccessToken, __resetAuthRefreshForTests } = await import("@/lib/api-client")
const { cambiarPerfil } = await import("./cambiar-perfil")
const { seguirPerfilDeSesion } = await import("@/features/navigation/lib/aplicar-perfil")
const { perfilActivo, debeElegirPerfil } = await import("@/features/navigation/lib/perfil")
const { createMockAccessToken, findUserByEmail } = await import("@/mocks/db/auth")

const BASE = "http://localhost/api"
api.defaults.baseURL = BASE
const EMAIL = "docente-acudiente@example.com"
const token = (prf?: string) => createMockAccessToken(findUserByEmail(EMAIL)!, prf ? { prf } : {})

const server = setupServer()
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())

let queryClient: QueryClient
const irA = vi.fn()

beforeEach(() => {
  __resetAuthRefreshForTests()
  setAuthToken(null)
  setAuthToken(token("FUNCIONARIO"))
  queryClient = new QueryClient()
  for (const f of [avisoError, avisoInfo, reconnect, irA]) f.mockReset()
  location.href = location.pathname
  server.use(http.post(`${BASE}/eval-col/acceso/perfil`, () => HttpResponse.json({ rows: [] })))
})

const responde = (status: number, body: object) =>
  server.use(http.post(`${BASE}/auth/perfil`, () => HttpResponse.json(body, { status })))

describe("cambiarPerfil", () => {
  it("guarda el token nuevo y solo entonces cambia menú, socket, pantalla y datos", async () => {
    let bearer: string | null = "sin llamar"
    let cuerpo: unknown
    server.use(
      http.post(`${BASE}/auth/perfil`, async ({ request }) => {
        bearer = request.headers.get("Authorization")
        cuerpo = await request.json()
        expect(perfilActivo()).toBe("FUNCIONARIO")
        return HttpResponse.json({ token: token("ACUDIENTE"), refreshToken: null, expiresIn: 3600 })
      }),
    )
    queryClient.setQueryData(["auth-user"], { email: EMAIL })
    queryClient.setQueryData(["navigation", "menu"], ["menú de funcionario"])
    queryClient.setQueryData(["comunicaciones", "canales"], ["chat de docentes"])
    // Una consulta en pantalla: no conserva lo del otro perfil y se vuelve a pedir.
    const pedidas: (string | null)[] = []
    const observador = new QueryObserver(queryClient, {
      queryKey: ["inicio"],
      queryFn: () => {
        pedidas.push(perfilActivo())
        return perfilActivo()
      },
    })
    const parar = observador.subscribe(() => undefined)
    await vi.waitFor(() => expect(pedidas).toEqual(["FUNCIONARIO"]))
    irA.mockImplementation(() => {
      expect(perfilActivo()).toBe("ACUDIENTE")
      expect(queryClient.getQueryData(["navigation", "menu"])).toBeUndefined()
      expect(queryClient.getQueryData(["comunicaciones", "canales"])).toBeUndefined()
    })

    await cambiarPerfil(queryClient, EMAIL, "ACUDIENTE", irA)

    expect(cuerpo).toEqual({ perfil: "ACUDIENTE" })
    expect(bearer).toBeNull()
    expect(irA).toHaveBeenCalledTimes(1)
    expect(reconnect).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryData(["auth-user"])).toEqual({ email: EMAIL })
    await vi.waitFor(() => expect(pedidas).toEqual(["FUNCIONARIO", "ACUDIENTE"]))
    parar()
  })

  it.each([
    [400, "perfil_invalido", "No se pudo cambiar de perfil. Intente de nuevo."],
    [403, "perfil_no_disponible", "Su cuenta ya no tiene ese perfil. Vuelva a iniciar sesión para ver sus perfiles vigentes."],
    [404, "not_found", "No se pudo cambiar de perfil. Intente de nuevo."],
    [503, "store_unavailable", "No se pudo cambiar de perfil. Revise su conexión e intente de nuevo."],
  ])("con %i no cambia nada y avisa una vez, sin pedir refresh", async (status, error, mensaje) => {
    responde(status, { error })
    queryClient.setQueryData(["comunicaciones", "canales"], ["chat de docentes"])
    const antes = getAuthToken()
    await cambiarPerfil(queryClient, EMAIL, "ACUDIENTE", irA)
    expect(getAuthToken()).toBe(antes)
    expect(queryClient.getQueryData(["comunicaciones", "canales"])).toEqual(["chat de docentes"])
    expect(irA).not.toHaveBeenCalled()
    expect(reconnect).not.toHaveBeenCalled()
    expect(avisoError.mock.calls).toEqual([[mensaje]])
  })

  it("un token sin el perfil cuenta como fallo", async () => {
    responde(200, { token: token() })
    await cambiarPerfil(queryClient, EMAIL, "ACUDIENTE", irA)
    expect(perfilActivo()).toBe("FUNCIONARIO")
    expect(avisoError).toHaveBeenCalledTimes(1)
  })

  it("401: la sesión venció, va al login", async () => {
    responde(401, { error: "session_idle" })
    await cambiarPerfil(queryClient, EMAIL, "ACUDIENTE", irA)
    expect(getAuthToken()).toBeNull()
    expect(location.href).toContain("/login")
    expect(irA).not.toHaveBeenCalled()
  })

  it("un refresh en vuelo no vuelve a poner el perfil anterior", async () => {
    server.use(
      http.post(`${BASE}/auth/refresh`, async () => {
        await new Promise((r) => setTimeout(r, 40))
        return HttpResponse.json({ token: token("FUNCIONARIO") })
      }),
    )
    responde(200, { token: token("ACUDIENTE") })
    const refresh = refreshAccessToken()
    await cambiarPerfil(queryClient, EMAIL, "ACUDIENTE", irA)
    await refresh
    expect(perfilActivo()).toBe("ACUDIENTE")
  })
})

describe("perfil cambiado desde otra pestaña", () => {
  const navigate = vi.fn()
  const router = { state: { location: { pathname: "/app/comunicaciones" } }, navigate }
  let dejar: () => void
  let otra: BroadcastChannel

  beforeEach(() => {
    navigate.mockReset()
    dejar = seguirPerfilDeSesion(queryClient, router as never)
    otra = new BroadcastChannel("ceval:auth-refresh")
  })
  afterEach(() => {
    dejar()
    otra.close()
  })
  const difundir = (t: string) => otra.postMessage({ type: "refreshed", token: t, at: Date.now() })

  it("toma el token, descarta los datos, reconecta y va a Inicio", async () => {
    queryClient.setQueryData(["comunicaciones", "canales"], ["chat de docentes"])
    difundir(token("ACUDIENTE"))
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledTimes(1))
    expect(perfilActivo()).toBe("ACUDIENTE")
    expect(queryClient.getQueryData(["comunicaciones", "canales"])).toBeUndefined()
    expect(reconnect).toHaveBeenCalledTimes(1)
    expect(avisoInfo).toHaveBeenCalledTimes(1)
  })

  it("un refresh normal de otra pestaña o de otra cuenta no toca nada", async () => {
    const antes = getAuthToken()
    difundir(token("FUNCIONARIO"))
    difundir(createMockAccessToken(findUserByEmail("acudiente@example.com")!, { prf: "ACUDIENTE" }))
    await new Promise((r) => setTimeout(r, 50))
    expect(getAuthToken()).toBe(antes)
    expect(navigate).not.toHaveBeenCalled()
  })

  it("el cambio propio no se aplica dos veces", async () => {
    responde(200, { token: token("ACUDIENTE") })
    await cambiarPerfil(queryClient, EMAIL, "ACUDIENTE", irA)
    expect(navigate).not.toHaveBeenCalled()
    expect(reconnect).toHaveBeenCalledTimes(1)
  })
})

describe("perfil del token", () => {
  it("sin prf la cuenta con dos perfiles tiene que elegir", () => {
    setAuthToken(token())
    expect(perfilActivo()).toBeNull()
    expect(debeElegirPerfil()).toBe(true)
    setAuthToken(token("ACUDIENTE"))
    expect(debeElegirPerfil()).toBe(false)
  })
})
