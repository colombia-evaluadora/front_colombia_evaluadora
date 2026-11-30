import { describe, expect, it, vi } from "vitest"

const runOrQueue = vi.fn()
vi.mock("@/lib/offline/outbox/engine", () => ({ runOrQueue: (...a: unknown[]) => runOrQueue(...a) }))

import { altaNueva, encolable } from "@/lib/offline/outbox/encolable"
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
    expect(send).toHaveBeenCalledWith({ nombre: "a" }, expect.objectContaining({ headers: expect.objectContaining({ "Idempotency-Key": "k" }), background: true }))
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
