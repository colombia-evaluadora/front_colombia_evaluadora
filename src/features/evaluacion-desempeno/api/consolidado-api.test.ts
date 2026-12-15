import { setupServer } from "msw/node"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// Contrato del Consolidado (docs/evaluacion-desempeno/contrato-back.md, §6) contra el mock.
vi.mock("@/config/env", () => ({
  env: { API_URL: "http://localhost/api", ENABLE_API_MOCKING: true, APP_URL: "http://localhost", NAME: "TEST" },
}))
vi.stubGlobal("window", { location: { pathname: "/app", href: "/app" } })
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const { evaluacionDesempenoHandlers } = await import("@/mocks/handlers/evaluacion-desempeno")
const { evaluacionDesempenoEvaluacionesHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-evaluaciones")
const { evaluacionDesempenoValoracionHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-valoracion")
const { evaluacionDesempenoRecursosHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-recursos")
const { evaluacionDesempenoConsolidadoHandlers } = await import("@/mocks/handlers/evaluacion-desempeno-consolidado")
const { reiniciarConfiguracionDesempeno, parametrosDb } = await import("@/mocks/db/evaluacion-desempeno/configuracion")
const { reiniciarCiclos } = await import("@/mocks/db/evaluacion-desempeno/ciclos")
const { reiniciarEvaluaciones, evaluacionesDb } = await import("@/mocks/db/evaluacion-desempeno/evaluaciones")
const { forzarFuncionMock } = await import("@/mocks/db/evaluacion-desempeno/funciones")
const q = await import("@/features/evaluacion-desempeno/api/query/use-consolidado-query")
const { celdasReservadas } = await import("@/features/evaluacion-desempeno/lib/consolidado")

const server = setupServer(
  ...evaluacionDesempenoHandlers,
  ...evaluacionDesempenoEvaluacionesHandlers,
  ...evaluacionDesempenoValoracionHandlers,
  ...evaluacionDesempenoRecursosHandlers,
  ...evaluacionDesempenoConsolidadoHandlers,
)
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())
beforeEach(() => {
  reiniciarConfiguracionDesempeno()
  reiniciarCiclos()
  reiniciarEvaluaciones()
  forzarFuncionMock("ATE")
})

const status = (e: unknown) => (e as { response?: { status?: number } }).response?.status
const base = { buscar: "", ciclo: null as number | null, page: 0, pageSize: 50 }
const avance = async (p: Partial<typeof base> = {}) => (await q.fetchAvanceConsolidado({ ...base, ...p })).rows
const resultados = async (p: Partial<typeof base> & { agrupar?: "ESTABLECIMIENTO" | "SEDE" | "TIPO_EVALUADO" | "AREA_GESTION" } = {}) =>
  (await q.fetchResultadosConsolidado({ ...base, agrupar: "ESTABLECIMIENTO", ...p })).rows

describe("Avance (D.4.CON.1)", () => {
  it("el Administrador territorial ve los ciclos de todos los establecimientos, sin nombres de personas", async () => {
    const filas = await avance({ ciclo: 2026 })
    expect(filas.map((f) => f.establecimiento)).toEqual(["IE Central", "IE La Esperanza", "IE Los Pinos", "IE Norte", "IE San José"])
    const central = filas.find((f) => f.establecimiento === "IE Central")!
    expect(central).toMatchObject({ ciclo: 2026, enSeguimiento: 12, valoradas: 6, notificadas: 6, enRecurso: 1, enFirme: 11, excluidas: 2 })
    const crudo = await (
      await fetch("http://localhost/api/eval-col/evaluacion-desempeno/consolidado/avance", { method: "POST", body: JSON.stringify({ CICLO: 2026 }) })
    ).text()
    expect(crudo).not.toMatch(/Juan Ramírez|Luisa Duarte|calificacion|nivel/)
  })

  it("sin Ciclo trae los 15 ciclos; el buscador filtra por establecimiento sin tildes", async () => {
    expect(await avance()).toHaveLength(15)
    expect((await avance({ buscar: "san jose" })).map((f) => f.ciclo)).toEqual([2026, 2025, 2024])
  })

  it("el Administrador del establecimiento solo ve el suyo; el Supervisor territorial, todos", async () => {
    forzarFuncionMock("ADM")
    expect(new Set((await avance()).map((f) => f.establecimiento))).toEqual(new Set(["IE Central"]))
    forzarFuncionMock("STE")
    expect(await avance()).toHaveLength(15)
  })

  it("las demás funciones reciben 403", async () => {
    for (const f of ["EVALUADO", "APOYO", "SUP", "EVR"]) {
      forzarFuncionMock(f)
      await expect(avance()).rejects.toSatisfy((e) => status(e) === 403)
    }
  })

  it("las anuladas no cuentan en ningún estado", async () => {
    const antes = (await avance({ ciclo: 2026, buscar: "central" }))[0]
    const e = evaluacionesDb.find((x) => x.cicloId === 1 && x.estado === "EN_FIRME")!
    e.estado = "ANULADA"
    const despues = (await avance({ ciclo: 2026, buscar: "central" }))[0]
    expect(despues.enFirme).toBe(antes.enFirme - 1)
  })
})

describe("Resultados agregados (D.4.CON.2)", () => {
  it("solo cuenta En firme y cada fila suma su total", async () => {
    const filas = await resultados({ ciclo: 2026 })
    expect(filas.find((f) => f.grupo === "IE Central")?.enFirme).toBe(11)
    expect(filas.find((f) => f.grupo === "IE Los Pinos")?.enFirme).toBe(9)
    for (const f of await resultados()) {
      const visibles = [f.sobresaliente, f.satisfactorio, f.noSatisfactorio]
      expect(visibles.filter((v) => v == null)).toHaveLength(f.reservadas.length)
      expect(f.grupoMinimo).toBe(5)
    }
  })

  it("el back reserva las celdas con la regla de lib/consolidado.ts (null + motivo), nunca una sola", async () => {
    const filas = await resultados({ ciclo: 2026 })
    const reservadas = filas.flatMap((f) => f.reservadas)
    expect(reservadas.length).toBeGreaterThan(0)
    for (const f of filas) expect(f.reservadas.length).not.toBe(1)
    // Con todos los ciclos los grupos son grandes: hay celdas sin reservar.
    const todos = await resultados()

    expect(todos.some((f) => f.reservadas.length === 0)).toBe(true)
    // La regla es la misma de lib/consolidado.ts (comprobada con los conteos sin reservar de un grupo mínimo de 1).
    parametrosDb.grupo_minimo_resultados = 1
    const abiertos = await resultados({ ciclo: 2026 })
    for (const f of abiertos) {
      const conteos = { sobresaliente: f.sobresaliente ?? 0, satisfactorio: f.satisfactorio ?? 0, no_satisfactorio: f.noSatisfactorio ?? 0 }
      const esperado = celdasReservadas(conteos, 5)
      expect(filas.find((x) => x.grupo === f.grupo)?.reservadas).toEqual(esperado)
    }
  })

  it("usa el grupo mínimo de la Configuración", async () => {
    parametrosDb.grupo_minimo_resultados = 20
    expect((await resultados({ ciclo: 2026 })).every((f) => f.reservadas.length === 3)).toBe(true)
  })

  it("agrupa por Sede, Tipo de evaluado y Área de gestión evaluada", async () => {
    expect((await resultados({ ciclo: 2026, agrupar: "SEDE" })).some((f) => f.grupo === "IE Central · Sede principal")).toBe(true)
    expect((await resultados({ ciclo: 2026, agrupar: "TIPO_EVALUADO" })).map((f) => f.grupo)).toContain("Docente")
    expect((await resultados({ agrupar: "AREA_GESTION" })).map((f) => f.grupo).sort()).toEqual(["Académica", "Administrativa"])
  })

  it("sin evaluaciones En firme no hay filas (estado vacío)", async () => {
    expect(await resultados({ ciclo: 2026, buscar: "no existe" })).toEqual([])
  })

  it("las evaluaciones En recurso no cuentan como resultado", async () => {
    const antes = (await resultados({ ciclo: 2026, buscar: "central" }))[0].enFirme
    evaluacionesDb.find((x) => x.cicloId === 1 && x.estado === "EN_FIRME")!.estado = "EN_RECURSO"
    expect((await resultados({ ciclo: 2026, buscar: "central" }))[0].enFirme).toBe(antes - 1)
  })
})

describe("Exportación estructurada (D.8.EXP.1 y 2)", () => {
  it("una fila por establecimiento con su código DANE, igual a Resultados agregados", async () => {
    const filas = await q.fetchExportacion({ ciclo: 2026, establecimientos: [], agrupar: "ESTABLECIMIENTO" })
    const agregados = await resultados({ ciclo: 2026 })
    expect(filas.map((f) => f.establecimiento)).toEqual(agregados.map((r) => r.grupo))
    const central = filas.find((f) => f.establecimiento === "IE Central")!
    expect(central).toMatchObject({ ciclo: 2026, codigoDane: "168001000112", enFirme: agregados.find((r) => r.grupo === "IE Central")!.enFirme })
  })

  it("filtra por establecimientos y agrupa dentro de cada uno, con las mismas celdas reservadas", async () => {
    const filas = await q.fetchExportacion({ ciclo: 2026, establecimientos: [12], agrupar: "TIPO_EVALUADO" })
    expect(new Set(filas.map((f) => f.establecimiento))).toEqual(new Set(["IE Central"]))
    for (const f of filas) expect(f.reservadas.length > 0).toBe([f.sobresaliente, f.satisfactorio, f.noSatisfactorio].includes(null))
  })

  it("solo la entidad territorial: el Administrador del establecimiento recibe 403", async () => {
    forzarFuncionMock("STE")
    expect((await q.fetchExportacion({ ciclo: 2026, establecimientos: [], agrupar: "ESTABLECIMIENTO" })).length).toBeGreaterThan(0)
    forzarFuncionMock("ADM")
    await expect(q.fetchExportacion({ ciclo: 2026, establecimientos: [], agrupar: "ESTABLECIMIENTO" })).rejects.toSatisfy((e) => status(e) === 403)
  })
})
