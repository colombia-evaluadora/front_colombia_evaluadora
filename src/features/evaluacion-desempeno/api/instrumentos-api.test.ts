import { setupServer } from "msw/node"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

// Contrato de la etapa 2 (pauta y encuestas, informe §2.1) contra el mock.
vi.mock("@/config/env", () => ({
  env: { API_URL: "http://localhost/api", ENABLE_API_MOCKING: true, APP_URL: "http://localhost", NAME: "TEST" },
}))
vi.stubGlobal("window", { location: { pathname: "/app", href: "/app" } })
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const { evaluacionDesempenoHandlers } = await import("@/mocks/handlers/evaluacion-desempeno")
const { evaluacionDesempenoEvaluacionesHandlers, funcionDe } = await import("@/mocks/handlers/evaluacion-desempeno-evaluaciones")
const { evaluacionDesempenoInstrumentosHandlers, reiniciarInstrumentos } = await import("@/mocks/handlers/evaluacion-desempeno-instrumentos")
const { reiniciarCiclos } = await import("@/mocks/db/evaluacion-desempeno/ciclos")
const { reiniciarEvaluaciones, evaluacionesDb } = await import("@/mocks/db/evaluacion-desempeno/evaluaciones")
const { forzarFuncionMock } = await import("@/mocks/db/evaluacion-desempeno/funciones")
const api = await import("@/features/evaluacion-desempeno/api/instrumentos")
const { fetchEvidencias } = await import("@/features/evaluacion-desempeno/api/query/use-evaluaciones-query")

const server = setupServer(...evaluacionDesempenoHandlers, ...evaluacionDesempenoEvaluacionesHandlers, ...evaluacionDesempenoInstrumentosHandlers)
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())
beforeEach(() => {
  reiniciarCiclos()
  reiniciarEvaluaciones()
  reiniciarInstrumentos()
  forzarFuncionMock("ADM")
})

const status = (e: unknown) => (e as { response?: { status?: number } }).response?.status
const enSeguimiento = () => evaluacionesDb.find((e) => e.estado === "EN_SEGUIMIENTO" && funcionDe(e) === "EVALUADOR")!

describe("Pauta de observación (D.7.OBS.1)", () => {
  it("guarda la pauta como evidencia Observación de clase, sin puntajes", async () => {
    const ev = enSeguimiento()
    const f = await api.fetchPautaFormulario(ev.id)
    expect(f.criterios.length).toBeGreaterThan(0)
    const grupo = f.grupos[0]
    await api.registrarPauta({
      evaluacionId: ev.id,
      valores: {
        fecha: "2026-11-20",
        grupo: grupo.id,
        area: grupo.areas[0].id,
        resultados: f.criterios.map((c) => ({ criterio: c.id, resultado: "SE_OBSERVO", comentario: "" })),
        observaciones: "Clase ordenada",
      },
    })
    const evidencias = await fetchEvidencias(ev.id)
    const [pauta] = await api.fetchPautas(ev.id)
    // El detalle de la evidencia encuentra su pauta por este id.
    expect(evidencias.find((x) => x.id === pauta.fkEvidencia)?.tipo).toBe("OBSERVACION_CLASE")
    expect(pauta.resultados).toHaveLength(f.criterios.length)
    expect(JSON.stringify(pauta)).not.toMatch(/puntaje|calificacion/i)
  })

  it("exige el resultado de cada criterio", async () => {
    const ev = enSeguimiento()
    const f = await api.fetchPautaFormulario(ev.id)
    const err = await api
      .registrarPauta({
        evaluacionId: ev.id,
        valores: { fecha: "2026-11-20", grupo: f.grupos[0].id, area: f.grupos[0].areas[0].id, resultados: [], observaciones: "" },
      })
      .catch((e: unknown) => e)
    expect(status(err)).toBe(400)
  })
})

describe("Encuestas (D.7.ENC.1 a 5a)", () => {
  it("reserva los resultados con menos de 5 respuestas y nunca manda comentarios", async () => {
    const ev = evaluacionesDb.find((e) => e.tipoEvaluado === "DOCENTE" && e.estado !== "EXCLUIDA" && e.estado !== "ANULADA")!
    const r = await api.fetchResultadosEncuesta(ev.id)
    const est = r.find((x) => x.dirigidaA === "ESTUDIANTES")!
    const acu = r.find((x) => x.dirigidaA === "ACUDIENTES")!
    expect(est.reservado).toBe(false)
    expect(est.respuestas).toBe(24)
    expect(acu.reservado).toBe(true)
    expect(acu.respuestas).toBeNull()
    expect(acu.afirmaciones).toHaveLength(0)
    expect(JSON.stringify(r)).not.toMatch(/comentario/i)
  })

  it("una respuesta por persona y sin edición", async () => {
    const [abierta] = (await api.fetchEncuestasPortal()).filter((e) => e.puedeResponder)
    const afirmaciones = await api.fetchAfirmaciones(abierta.id)
    const enviar = () =>
      api.responderEncuesta({
        encuestaId: abierta.id,
        estudianteId: abierta.estudianteId,
        respuestas: afirmaciones.map((a) => ({ afirmacion: a.id, respuesta: "SIEMPRE" as const })),
        comentarios: "",
      })
    await enviar()
    expect(status(await enviar().catch((e: unknown) => e))).toBe(400)
    const despues = (await api.fetchEncuestasPortal()).find((e) => e.id === abierta.id)!
    expect(despues.respondida).toBe(true)
  })
})
