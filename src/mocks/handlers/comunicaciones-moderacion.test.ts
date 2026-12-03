import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { setupServer } from "msw/node"

import { comunicacionesModeracionHandlers } from "@/mocks/handlers/comunicaciones-moderacion"
import { chatSearchSchema } from "@/features/comunicaciones/chat/api/schema"

const rol = vi.hoisted(() => ({ actual: "CEVAL-RECTOR" }))
vi.mock("@/mocks/handlers/comunicaciones-elecciones", () => ({
  usuarioDe: () => ({ roles: [rol.actual] }),
}))

const server = setupServer(...comunicacionesModeracionHandlers)
beforeAll(() => server.listen())
afterAll(() => server.close())

async function llamar(metodo: string, ruta: string, body?: unknown) {
  const res = await fetch(`http://localhost/api/eval-col/comunicaciones/${ruta}`, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = (await res.json()) as { rows?: Record<string, unknown>[]; message?: string }
  return { status: res.status, filas: json.rows ?? [] }
}

describe("moderación de la mensajería (mock)", () => {
  it("lista datos y un reporte nuevo llega a la bandeja", async () => {
    rol.actual = "CEVAL-COORDINADOR"
    const antes = (await llamar("GET", "moderacion/reportes")).filas.length
    expect(antes).toBeGreaterThan(0)
    rol.actual = "CEVAL-DOCENTE"
    expect((await llamar("POST", "conversaciones/1/reportar", { MOTIVO: " " })).status).toBe(400)
    expect((await llamar("POST", "conversaciones/1/reportar", { MOTIVO: "Insultos" })).status).toBe(200)
    expect((await llamar("GET", "moderacion/reportes")).status).toBe(403)
    rol.actual = "CEVAL-COORDINADOR"
    expect((await llamar("GET", "moderacion/reportes")).filas).toHaveLength(antes + 1)
  })

  it("la conversación reportada en la bandeja del supervisor: abrirla la marca vista y ocultarla es solo para él", async () => {
    rol.actual = "CEVAL-COORDINADOR"
    const antes = (await llamar("GET", "moderacion/reportes")).filas.find((r) => r.id === 1)
    expect(antes).toMatchObject({ noLeido: true, oculto: false })
    await llamar("GET", "moderacion/reportes/1/mensajes")
    expect((await llamar("GET", "moderacion/reportes")).filas.find((r) => r.id === 1)).toMatchObject({ noLeido: false })
    rol.actual = "CEVAL-RECTOR"
    expect((await llamar("PATCH", "moderacion/reportes/1/ocultar")).status).toBe(403)
    rol.actual = "CEVAL-COORDINADOR"
    expect((await llamar("PATCH", "moderacion/reportes/1/ocultar")).status).toBe(200)
    expect((await llamar("GET", "moderacion/reportes")).filas.find((r) => r.id === 1)).toMatchObject({
      oculto: true,
      estado: "PENDIENTE",
    })
  })

  it("el rector no ve reportes ni la conversación reportada", async () => {
    rol.actual = "CEVAL-RECTOR"
    expect((await llamar("GET", "moderacion/reportes")).status).toBe(403)
    expect((await llamar("GET", "moderacion/reportes/1/mensajes")).status).toBe(403)
    expect((await llamar("PATCH", "moderacion/reportes/1/revisar")).status).toBe(403)
    rol.actual = "CEVAL-COORDINADOR"
    expect((await llamar("GET", "moderacion/reportes/1/mensajes")).status).toBe(200)
  })

  it("el supervisor de sede suspende y levanta desde la conversación reportada, no directo", async () => {
    rol.actual = "CEVAL-COORDINADOR"
    expect((await llamar("POST", "moderacion/suspensiones", { FK_USUARIO: 3, MOTIVO: "x", SEDES: [1] })).status).toBe(403)
    const participantes = (await llamar("GET", "moderacion/reportes/1/participantes")).filas
    expect(participantes.length).toBeGreaterThan(0)
    const usuario = participantes[0].id as number
    expect((await llamar("POST", "moderacion/reportes/1/suspender", { USUARIOS: [usuario] })).status).toBe(400)
    expect((await llamar("POST", "moderacion/reportes/1/suspender", { USUARIOS: [usuario], MOTIVO: "x" })).status).toBe(200)
    expect((await llamar("GET", "moderacion/reportes/1/participantes")).filas.find((p) => p.id === usuario)).toMatchObject({
      suspendido: true,
    })
    expect((await llamar("POST", "moderacion/reportes/1/levantar", { USUARIOS: [usuario], MOTIVO: "revisado" })).status).toBe(200)
    expect((await llamar("GET", "moderacion/configuracion")).status).toBe(403)
    expect((await llamar("PUT", "moderacion/configuracion", { HORA_INICIO: "", HORA_FIN: "" })).status).toBe(403)
  })

  it("el rector suspende con sedes, sin duplicar, y levanta con motivo; el docente no", async () => {
    rol.actual = "CEVAL-DOCENTE"
    expect((await llamar("POST", "moderacion/suspensiones", { FK_USUARIO: 2, MOTIVO: "x", SEDES: [1] })).status).toBe(403)
    rol.actual = "CEVAL-RECTOR"
    expect((await llamar("POST", "moderacion/suspensiones", { FK_USUARIO: 2, SEDES: [1] })).status).toBe(400)
    expect((await llamar("POST", "moderacion/suspensiones", { FK_USUARIO: 2, MOTIVO: "x" })).status).toBe(400)
    expect((await llamar("POST", "moderacion/suspensiones", { FK_USUARIO: 2, MOTIVO: "x", SEDES: [1] })).status).toBe(200)
    expect((await llamar("POST", "moderacion/suspensiones", { FK_USUARIO: 2, MOTIVO: "x", SEDES: [1] })).status).toBe(409)
    // Otra sede: convive con la primera.
    expect((await llamar("POST", "moderacion/suspensiones", { FK_USUARIO: 2, MOTIVO: "x", SEDES: [2] })).status).toBe(200)
    const lista = (await llamar("GET", "moderacion/suspensiones")).filas
    expect(lista).toHaveLength(2)
    expect((await llamar("PATCH", `moderacion/suspensiones/${lista[0].id}/levantar`)).status).toBe(400)
    expect((await llamar("PATCH", `moderacion/suspensiones/${lista[0].id}/levantar`, { MOTIVO: "ok" })).status).toBe(200)
    expect((await llamar("GET", "moderacion/suspensiones")).filas).toHaveLength(1)
  })

  it("guarda el horario y rechaza uno invertido", async () => {
    rol.actual = "CEVAL-RECTOR"
    const malo = { HORA_INICIO: "18:00", HORA_FIN: "06:00", INCLUYE_SABADO: "N" }
    expect((await llamar("PUT", "moderacion/configuracion", malo)).status).toBe(400)
    await llamar("PUT", "moderacion/configuracion", { HORA_INICIO: "07:00", HORA_FIN: "17:00", INCLUYE_SABADO: "S" })
    expect((await llamar("GET", "moderacion/configuracion")).filas[0]).toMatchObject({ horaInicio: "07:00", incluyeSabado: true })
  })
})

describe("deep link ?moderacion=", () => {
  it("acepta un id y descarta lo inválido sin tirar", () => {
    expect(chatSearchSchema.parse({ moderacion: "7" }).moderacion).toBe(7)
    expect(chatSearchSchema.parse({ moderacion: "abc" }).moderacion).toBeUndefined()
  })
})
