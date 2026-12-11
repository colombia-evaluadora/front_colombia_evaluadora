import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { setupServer } from "msw/node"

import { informesHandlers } from "@/mocks/handlers/informes"

const server = setupServer(...informesHandlers)

// Los handlers de Informes usan rutas relativas: MSW las resuelve contra `location.href`.
beforeAll(() => {
  vi.stubGlobal("location", new URL("http://localhost/"))
  server.listen()
})
afterEach(() => server.resetHandlers())
afterAll(() => {
  server.close()
  vi.unstubAllGlobals()
})

const BASE = "http://localhost/api/eval-col/informes"

async function post<T = Record<string, unknown>>(ruta: string, body: unknown) {
  const res = await fetch(`${BASE}/${ruta}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const json = (await res.json()) as { rows?: T[]; message?: string }
  return { status: res.status, rows: json.rows ?? [], message: json.message }
}

describe("POST /informes/grupo (mock): estado del período", () => {
  it("el período terminado sin guardar es SIN_DEFINITIVAS, habilita guardar y marca P", async () => {
    const { rows } = await post<{
      estado_periodo: string
      puede_guardar_definitivas: boolean
      asignaturas: { marca: string | null }[]
    }>("grupo", { FK_TGRUPO: 502, PERIODOS: [202], SEARCH: null })
    expect(rows[0]).toMatchObject({ estado_periodo: "SIN_DEFINITIVAS", puede_guardar_definitivas: true })
    expect(rows[0].asignaturas.every((a) => a.marca === "P")).toBe(true)
  })

  it("un período sin terminar es NO_CALIFICADO y no habilita guardar", async () => {
    const { rows } = await post<{ estado_periodo: string; puede_guardar_definitivas: boolean }>("grupo", {
      FK_TGRUPO: 502,
      PERIODOS: [204],
      SEARCH: null,
    })
    expect(rows[0]).toMatchObject({ estado_periodo: "NO_CALIFICADO", puede_guardar_definitivas: false })
  })
})

describe("POST /informes/definitivas/previsualizar y /informes/guardar (mock)", () => {
  it("6°B · PE2 trae las notas Sin calificar con causa y consecuencia (DEF.2)", async () => {
    const { rows } = await post<{ sin_calificar: { consecuencia: string }[]; puede_guardar: boolean }>(
      "definitivas/previsualizar",
      { FK_TGRUPO: 501, FK_TPERIODO_EVALUACION: 202 },
    )
    expect(rows[0].puede_guardar).toBe(true)
    expect(rows[0].sin_calificar.map((n) => n.consecuencia)).toContain("Del establecimiento: se puede nivelar")
  })

  it("guardar devuelve el contrato nuevo y un segundo guardado responde 400", async () => {
    const primero = await post<{ guardadas: number; detalle: { resultado: string }[]; actualizadas?: number }>(
      "guardar",
      { FK_TGRUPO: 502, FK_TPERIODO_EVALUACION: 202, MATRICULAS: null },
    )
    expect(primero.status).toBe(200)
    expect(primero.rows[0].guardadas).toBeGreaterThan(0)
    expect(primero.rows[0].detalle[0].resultado).toBe("guardada")
    expect(primero.rows[0]).not.toHaveProperty("actualizadas")

    const segundo = await post("guardar", { FK_TGRUPO: 502, FK_TPERIODO_EVALUACION: 202, MATRICULAS: null })
    expect(segundo.status).toBe(400)

    const { rows } = await post<{ estado_periodo: string }>("grupo", { FK_TGRUPO: 502, PERIODOS: [202], SEARCH: null })
    expect(rows[0].estado_periodo).toBe("CON_DEFINITIVAS")
  })
})

describe("pendientes y cierre (mock)", () => {
  it("responsables pagina y repite el total en cada fila", async () => {
    const { rows } = await post<{ total: number }>("pendientes/responsables", {
      GRUPOS: [501, 502, 503],
      PERIODOS: null,
      LIMITE: 2,
      OFFSET: 0,
    })
    expect(rows).toHaveLength(2)
    expect(rows[0].total).toBe(13)
  })

  it("pide el alcance: sin grupos ni sede, año y jornada responde 400", async () => {
    const res = await post("cierre/sin-nota-final", { GRUPOS: null, FK_TSEDE: null, ANIO: null })
    expect(res.status).toBe(400)
  })

  it("cerrar como Sin calificar valida el motivo y no se puede repetir", async () => {
    const corto = await post("cierre/sin-calificar", { FK_TMATRICULA: 9102, FK_TASIGNATURA: 4406, MOTIVO: "corto" })
    expect(corto.status).toBe(400)

    const motivo = "El Responsable de Inglés se retiró y no hubo reemplazo."
    const ok = await post("cierre/sin-calificar", { FK_TMATRICULA: 9102, FK_TASIGNATURA: 4406, MOTIVO: motivo })
    expect(ok.status).toBe(200)
    const repetido = await post("cierre/sin-calificar", { FK_TMATRICULA: 9102, FK_TASIGNATURA: 4406, MOTIVO: motivo })
    expect(repetido.status).toBe(409)

    const { rows } = await post("cierre/sin-nota-final", { GRUPOS: [502], LIMITE: 20, OFFSET: 0 })
    expect(rows).toHaveLength(0)
  })

  it("homologada/origen devuelve las actividades del grupo anterior", async () => {
    const { rows } = await post<{ origen: { grupo_origen: string; actividades: unknown[] } }>("homologada/origen", {
      FK_TMATRICULA: 9102,
      FK_TMATRICULA_NOTA_HOMOLOGADA: 1,
    })
    expect(rows[0].origen.actividades).toHaveLength(3)
  })
})
