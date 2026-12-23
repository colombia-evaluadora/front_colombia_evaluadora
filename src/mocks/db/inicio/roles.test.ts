import { setupServer } from "msw/node"
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"

// Coherencia de los Inicios de rol de los mocks (cifras del prototipo, armadas a mano): que cada rol cargue, que
// sus códigos no se repitan y que cada Ver, engranaje y Ampliar lleve a algo que existe.
vi.mock("@/config/env", () => ({
  env: { API_URL: "http://localhost/api", ENABLE_API_MOCKING: true, APP_URL: "http://localhost", NAME: "TEST" },
}))
vi.stubGlobal("window", { location: { pathname: "/app", href: "/app" } })
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const { router } = await import("@/router")
const { inicioHandlers } = await import("@/mocks/handlers/inicio")
const { ROLES_INICIO_MOCK, forzarRolMock } = await import("@/mocks/db/inicio/roles")
const { reiniciarPreferencia } = await import("@/mocks/db/inicio/inicio")
const { fetchContextoInicio, fetchTarjetasInicio, fetchAmpliarTarjeta } = await import("@/features/inicio/api/query/use-inicio-query")
const { fetchConfiguracionIndicador, fetchComparacion } = await import("@/features/inicio/api/query/use-configuracion-query")
const { fetchOpcionesDesglose } = await import("@/features/inicio/api/query/use-desglose-query")
const { FILTROS_INICIO_VACIOS } = await import("@/features/inicio/api/types/inicio")

const server = setupServer(...inicioHandlers)
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())
afterEach(() => {
  forzarRolMock(null)
  reiniciarPreferencia()
})

/** Rutas de la app como expresiones (`$param` → un segmento). */
const rutas = (Object.values(router.routesById) as { fullPath: string }[])
  .map((r) => r.fullPath.replace(/\/$/, ""))
  .filter((p) => p.startsWith("/app"))
  .map((p) => new RegExp(`^${p.replace(/\$[^/]+/g, "[^/]+")}$`))
const existeRuta = (ruta: string) => rutas.some((r) => r.test(ruta.split(/[?#]/)[0].replace(/\/$/, "")))

describe.each(ROLES_INICIO_MOCK.map((r) => [r.clave, r] as const))("Inicio del rol %s", (clave, rol) => {
  it("carga el contexto y las tarjetas, sin códigos repetidos", async () => {
    forzarRolMock(clave)
    const contexto = await fetchContextoInicio()
    expect(contexto.rol).toBeTruthy()
    const t = await fetchTarjetasInicio(FILTROS_INICIO_VACIOS)
    const codigos = [...rol.atencion, ...rol.indicadores].map((x) => x.codigo)
    expect(new Set(codigos).size).toBe(codigos.length)
    if (rol.accesosDirectos) expect(t.accesosDirectos?.length).toBeGreaterThan(0)
    else expect(t.atencion.length + t.indicadores.length).toBeGreaterThan(0)
  })

  it("cada Ver lleva a una ruta que existe y cada desglose tiene opciones", async () => {
    forzarRolMock(clave)
    for (const t of [...rol.atencion, ...rol.indicadores]) {
      if (!t.ver) continue
      // Vistas del portal que se construyen por subsección: el rol las declara y no pueden ser otras.
      if (rol.rutasPendientes?.includes(t.ver.ruta)) continue
      expect(existeRuta(t.ver.ruta), `${t.codigo} → ${t.ver.ruta}`).toBe(true)
      if (t.ver.ruta.startsWith("/app/inicio/desglose/")) {
        await expect(fetchOpcionesDesglose(t.codigo)).resolves.toBeTruthy()
      }
    }
    for (const a of rol.accesosDirectos ?? []) expect(existeRuta(a.ruta), a.ruta).toBe(true)
  })

  // Recorre todas las tarjetas del rol contra el mock (con sus demoras): más tiempo que el de por defecto.
  it("cada engranaje abre su configuración y cada Ampliar trae su tabla", { timeout: 60_000 }, async () => {
    forzarRolMock(clave)
    for (const t of [...rol.atencion, ...rol.indicadores]) {
      if (t.engranaje?.tipo === "INDICADOR") {
        const config = await fetchConfiguracionIndicador(t.codigo)
        expect(config?.modo, t.codigo).toBe(t.engranaje.modo)
      }
      if (t.engranaje?.tipo === "COMPARACION") {
        expect((await fetchComparacion(t.codigo))?.modo, t.codigo).toBe(t.engranaje.modo)
      }
      if (t.ampliar && (t.grafica || t.lista)) {
        const a = await fetchAmpliarTarjeta(t.codigo, FILTROS_INICIO_VACIOS, t.lista ? "URGENCIA" : "VALOR", false)
        expect(a.tabla.columnas.length, t.codigo).toBeGreaterThan(0)
      }
    }
  })
})

describe("Inicio del portal del acudiente", () => {
  it("la lista trae los estudiantes a cargo y cada uno su tarjeta compacta", async () => {
    const { fetchListaTarjetasInicio, fetchTarjetaInicio } = await import("@/features/inicio/api/query/use-inicio-query")
    forzarRolMock("ACU_4")
    const lista = await fetchListaTarjetasInicio(FILTROS_INICIO_VACIOS)
    expect(lista.estudiantes?.map((e) => e.nombre)).toHaveLength(4)
    expect(lista.resumenEstudiante).toBeTruthy()
    for (const e of lista.estudiantes ?? []) {
      const t = await fetchTarjetaInicio(lista.resumenEstudiante!, { ...FILTROS_INICIO_VACIOS, matricula: e.matriculaId })
      expect(t.titulo).toBe(e.nombre)
    }
  })

  it("los demás roles no reciben estudiantes", async () => {
    const { fetchListaTarjetasInicio } = await import("@/features/inicio/api/query/use-inicio-query")
    forzarRolMock("ADM")
    expect((await fetchListaTarjetasInicio(FILTROS_INICIO_VACIOS)).estudiantes).toBeNull()
  })
})

describe("Inicio del portal del estudiante", () => {
  it("la lista trae solo su matrícula y una sola tarjeta de atención", async () => {
    const { fetchListaTarjetasInicio } = await import("@/features/inicio/api/query/use-inicio-query")
    forzarRolMock("EST_MEDIA")
    const lista = await fetchListaTarjetasInicio(FILTROS_INICIO_VACIOS)
    expect(lista.estudiantes).toHaveLength(1)
    expect(lista.resumenEstudiante).toBeNull()
    expect(lista.atencion.map((t) => t.codigo)).toEqual(["CM_EST_COMUNICADOS_ACTIVIDADES"])
    expect(lista.indicadores.map((t) => t.codigo)).toContain("GE_EST_HORAS_SERVICIO_SOCIAL")
  })

  it("sin servicio social para quien no es de Media", async () => {
    const { fetchListaTarjetasInicio } = await import("@/features/inicio/api/query/use-inicio-query")
    forzarRolMock("EST")
    const lista = await fetchListaTarjetasInicio(FILTROS_INICIO_VACIOS)
    expect(lista.indicadores.map((t) => t.codigo)).not.toContain("GE_EST_HORAS_SERVICIO_SOCIAL")
  })
})
