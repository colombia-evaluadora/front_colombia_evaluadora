import { setupServer } from "msw/node"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// Contrato de Configuración (docs/evaluacion-desempeno/contrato-back.md, §1 y §2) contra el mock de MSW.
vi.mock("@/config/env", () => ({
  env: { API_URL: "http://localhost/api", ENABLE_API_MOCKING: true, APP_URL: "http://localhost", NAME: "TEST" },
}))
vi.stubGlobal("window", { location: { pathname: "/app", href: "/app" } })
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const { evaluacionDesempenoHandlers } = await import("@/mocks/handlers/evaluacion-desempeno")
const { reiniciarConfiguracionDesempeno } = await import("@/mocks/db/evaluacion-desempeno/configuracion")
const { forzarFuncionMock } = await import("@/mocks/db/evaluacion-desempeno/funciones")
const q = await import("@/features/evaluacion-desempeno/api/query/use-configuracion-query")
const m = await import("@/features/evaluacion-desempeno/api/mutations/configuracion")

const server = setupServer(...evaluacionDesempenoHandlers)
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())
beforeEach(() => {
  reiniciarConfiguracionDesempeno()
  forzarFuncionMock("ATE")
})

const mensaje = (e: unknown) => (e as { response?: { data?: { message?: string } } }).response?.data?.message

describe("contexto y «Ver como»", () => {
  it("el Administrador territorial configura; el rector evaluador no", async () => {
    expect((await q.fetchContextoDesempeno()).puedeConfigurar).toBe(true)
    forzarFuncionMock("ADM")
    const adm = await q.fetchContextoDesempeno()
    expect(adm.puedeConfigurar).toBe(false)
    expect(adm.esEvaluador).toBe(true)
  })
})

describe("protocolos (D.5.PRO)", () => {
  it("lista los dos protocolos del prototipo y filtra por estado", async () => {
    const todos = await q.fetchProtocolos({ buscar: "", estado: "", page: 0, pageSize: 50 })
    expect(todos.rows.map((p) => [p.version, p.estado, p.usadoEnCiclos])).toEqual([
      ["1", "ACTIVO", 1],
      ["0", "INACTIVO", 2],
    ])
    expect((await q.fetchProtocolos({ buscar: "", estado: "INACTIVO", page: 0, pageSize: 50 })).rows).toHaveLength(1)
    expect((await q.fetchProtocolos({ buscar: "2026-0412", estado: "", page: 0, pageSize: 50 })).totalCount).toBe(1)
  })

  it("un protocolo usado no se edita; se crea su versión nueva con las competencias", async () => {
    const usado = await q.fetchProtocolo(2)
    const valores = { nombre: usado.nombre, version: usado.version, actoAdopcion: "X", vigenteDesde: "2027-01-01", competencias: usado.competencias }
    await expect(m.guardarProtocolo({ id: 2, versionDe: null, valores })).rejects.toSatisfy((e) => mensaje(e)?.includes("ya se usó") ?? false)
    const { id } = await m.guardarProtocolo({ id: null, versionDe: 2, valores: { ...valores, version: "2", actoAdopcion: "Resolución CNSC 2027-0101" } })
    const nueva = await q.fetchProtocolo(id)
    expect(nueva.version).toBe("2")
    expect(nueva.puedeEditar).toBe(true)
    expect(nueva.competencias).toHaveLength(usado.competencias.length)
  })

  it("rechaza un protocolo incompleto o con la versión repetida", async () => {
    const usado = await q.fetchProtocolo(2)
    const base = { nombre: "Protocolo CNSC", version: "1", actoAdopcion: "X", vigenteDesde: "2027-01-01", competencias: usado.competencias }
    await expect(m.guardarProtocolo({ id: null, versionDe: null, valores: base })).rejects.toSatisfy(
      (e) => mensaje(e) === "Ya existe el Protocolo CNSC versión 1.",
    )
    const incompleto = { ...base, version: "9", competencias: usado.competencias.filter((c) => c.tipo === "FUNCIONAL") }
    await expect(m.guardarProtocolo({ id: null, versionDe: null, valores: incompleto })).rejects.toSatisfy(
      (e) => mensaje(e)?.includes("falta una competencia comportamental") ?? false,
    )
  })

  it("inactivar y activar; quien no configura recibe 403", async () => {
    await m.cambiarEstadoProtocolo({ id: 2, activo: false })
    expect((await q.fetchProtocolo(2)).estado).toBe("INACTIVO")
    forzarFuncionMock("STE")
    await expect(m.cambiarEstadoProtocolo({ id: 2, activo: true })).rejects.toSatisfy(
      (e) => mensaje(e) === "No tiene permiso para modificar la configuración.",
    )
  })
})

describe("cronograma (D.5.CRO)", () => {
  it("trae el de 2026 · A del prototipo y uno vacío para un año sin cronograma", async () => {
    const c = await q.fetchCronograma(2026, "A")
    expect(c.version).toBe(2)
    expect(c.etapas).toHaveLength(6)
    const vacio = await q.fetchCronograma(2027, "A")
    expect(vacio.id).toBeNull()
    expect(vacio.etapas).toEqual([])
  })

  it("crea y publica uno nuevo; sin pesos que sumen 100 no publica", async () => {
    const vacio = await q.fetchCronograma(2027, "A")
    const borrador = {
      ...vacio,
      protocoloId: 2,
      etapas: [
        { id: null, tipo: "SEGUIMIENTO" as const, nombre: "Seguimiento I", inicio: "2027-06-01", fin: "2027-06-30", peso: null },
        { id: null, tipo: "VALORACION_FINAL" as const, nombre: null, inicio: "2027-11-01", fin: "2027-11-20", peso: 90 },
        { id: null, tipo: "NOTIFICACION_RECURSOS" as const, nombre: null, inicio: "2027-11-21", fin: "2027-12-05", peso: null },
      ],
    }
    await expect(m.publicarCronograma(borrador)).rejects.toSatisfy((e) => mensaje(e)?.includes("deben sumar 100") ?? false)
    const guardado = await q.fetchCronograma(2027, "A")
    expect(guardado.id).not.toBeNull()
    const publicado = await m.publicarCronograma({ ...guardado, etapas: guardado.etapas.map((e) => (e.tipo === "VALORACION_FINAL" ? { ...e, peso: 100 } : e)) })
    expect(publicado.estado).toBe("PUBLICADO")
    // Cambiar uno publicado abre la versión siguiente en borrador.
    const v2 = await m.guardarCronograma({ ...publicado, etapas: publicado.etapas.map((e) => (e.tipo === "SEGUIMIENTO" ? { ...e, fin: "2027-07-10" } : e)) })
    expect(v2.version).toBe(2)
    expect(v2.estado).toBe("BORRADOR")
  })

  it("las etapas que ya cerraron no se cambian (hoy, 04/12/2026)", async () => {
    const c = await q.fetchCronograma(2026, "A")
    const cambiado = { ...c, etapas: c.etapas.map((e) => (e.nombre === "Seguimiento I" ? { ...e, fin: "2026-07-05" } : e)) }
    await expect(m.publicarCronograma(cambiado)).rejects.toSatisfy((e) => mensaje(e) === "La etapa Seguimiento I ya cerró: no se puede cambiar.")
  })
})

describe("parámetros (D.5.PAR.1)", () => {
  it("guarda y valida el grupo mínimo entre 3 y 20", async () => {
    const p = await q.fetchParametros()
    expect(p.grupoMinimoResultados).toBe(5)
    await m.guardarParametros({ ...p, diasFijacionEdicto: 12 })
    expect((await q.fetchParametros()).diasFijacionEdicto).toBe(12)
    await expect(m.guardarParametros({ ...p, grupoMinimoResultados: 2 })).rejects.toSatisfy(
      (e) => mensaje(e) === "El grupo mínimo para mostrar resultados va entre 3 y 20.",
    )
  })
})
