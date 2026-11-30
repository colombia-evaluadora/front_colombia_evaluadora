import { describe, expect, it, vi } from "vitest"

const runOrQueue = vi.fn()
vi.mock("@/lib/offline/outbox/engine", () => ({ runOrQueue: (...a: unknown[]) => runOrQueue(...a) }))

import { altaNueva, encolable, porId } from "@/lib/offline/outbox/encolable"
import { getOutboxHandler } from "@/lib/offline/outbox/registry"
import type { SendCtx } from "@/lib/offline/outbox/types"

describe("encolable", () => {
  const send = vi.fn().mockResolvedValue({ id: 9 })
  const crear = encolable({
    kind: "test.encolable",
    entityKey: (p: { nombre: string }) => altaNueva("test", p),
    describe: () => ({ titulo: "t", detalle: "" }),
    invalidates: () => [["test"]],
    send: (p: { nombre: string }, req) => send(p, req),
  })

  it("al enviar desde la cola pasa la Idempotency-Key fija de la op", async () => {
    await getOutboxHandler("test.encolable")!.send({ nombre: "a" }, { idempotencyKey: "k", capturedAt: 0, background: true } as SendCtx)
    expect(send).toHaveBeenCalledWith({ nombre: "a" }, expect.objectContaining({ idempotencyBase: "k", background: true }))
  })

  it("con red devuelve la respuesta; encolada, { queued: true }", async () => {
    runOrQueue.mockResolvedValueOnce({ queued: false, result: { id: 9 } })
    expect(await crear({ nombre: "a" })).toEqual({ id: 9 })
    runOrQueue.mockResolvedValueOnce({ queued: true, op: {} })
    expect(await crear({ nombre: "a" })).toEqual({ queued: true })
  })

  it("la entidad de una alta es estable por contenido y distinta entre altas", () => {
    expect(altaNueva("x", { a: 1 })).toBe(altaNueva("x", { a: 1 }))
    expect(altaNueva("x", { a: 1 })).not.toBe(altaNueva("x", { a: 2 }))
  })
})

describe("encolable con archivos y varios pasos", () => {
  const send = vi.fn().mockResolvedValue({ ok: true })
  const conSoporte = encolable({
    kind: "test.archivos",
    entityKey: porId("test"),
    describe: () => ({ titulo: "t", detalle: "" }),
    invalidates: () => [["test"]],
    send: (p: { casoId: number; acta: File | null; pruebas: { archivo: File | null }[] }, req) => send(p, req),
  })

  it("guarda los archivos (también anidados) en la cola y los devuelve como File al enviar", async () => {
    const acta = new File(["a"], "acta.pdf")
    const prueba = new File(["p"], "p.png")
    runOrQueue.mockResolvedValueOnce({ queued: true, op: {} })
    await conSoporte({ casoId: 4, acta, pruebas: [{ archivo: prueba }, { archivo: null }] })
    const [kind, payload, opciones] = runOrQueue.mock.calls.at(-1)!
    expect(kind).toBe("test.archivos")
    expect(Object.values(opciones.files)).toEqual([acta, prueba])
    expect(payload.acta).toMatchObject({ __archivoCola: expect.any(String) })

    const archivos = opciones.files as Record<string, File>
    await getOutboxHandler("test.archivos")!.send(payload, {
      idempotencyKey: "k",
      background: true,
      getFile: async (clave: string) => archivos[clave],
    } as unknown as SendCtx)
    expect(send.mock.calls[0][0]).toEqual({ casoId: 4, acta, pruebas: [{ archivo: prueba }, { archivo: null }] })
  })

  it("la entidad sale del primer id del payload", () => {
    expect(porId("x")({ casoId: 7, otro: 1 })).toBe("x:casoId:7")
    expect(porId("x")({ nombre: "a" })).toMatch(/^x:nueva:/)
  })
})
