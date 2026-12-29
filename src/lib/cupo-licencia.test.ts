// @vitest-environment jsdom
import { http, HttpResponse } from "msw"
import { setupServer } from "msw/node"
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest"

import { conCupoReservado, fetchEntorno } from "@/lib/cupo-licencia"

const BASE = "*/sso-admin/licencia/COLOMBIA-EVALUADORA/reservas"
const abandonadas: string[] = []
const abandonar = http.post(`${BASE}/:id/abandonar`, ({ params }) => {
  abandonadas.push(String(params.id))
  return new HttpResponse(null, { status: 204 })
})
const reservar = (exigida: boolean) =>
  http.post(BASE, () => HttpResponse.json({ exigida, id: exigida ? "r1" : null }))

const server = setupServer()
beforeAll(() => server.listen())
beforeEach(() => {
  abandonadas.length = 0
  server.use(abandonar)
})
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

it("sin acceso al entorno se toma como producción", async () => {
  server.use(
    http.get("*/sso-admin/licencia/COLOMBIA-EVALUADORA/entorno", () => new HttpResponse(null, { status: 403 })),
  )
  await expect(fetchEntorno()).resolves.toBe("PRODUCCION")
})

it("aparta el cupo y crea", async () => {
  server.use(reservar(true))
  await expect(conCupoReservado(async () => "creado")).resolves.toBe("creado")
  expect(abandonadas).toEqual([])
})

it("devuelve el cupo si la creación falla y conserva el error original", async () => {
  server.use(reservar(true))
  await expect(conCupoReservado(() => Promise.reject(new Error("DANE repetido")))).rejects.toThrow("DANE repetido")
  expect(abandonadas).toEqual(["r1"])
})

it("no crea si la licencia no da cupo", async () => {
  server.use(http.post(BASE, () => HttpResponse.json({ message: "Cupo completo" }, { status: 409 })))
  const crear = vi.fn()
  await expect(conCupoReservado(crear)).rejects.toMatchObject({ response: { status: 409 } })
  expect(crear).not.toHaveBeenCalled()
})

it("sin licencia configurada no hay cupo que devolver", async () => {
  server.use(reservar(false))
  await expect(conCupoReservado(() => Promise.reject(new Error("x")))).rejects.toThrow("x")
  expect(abandonadas).toEqual([])
})
