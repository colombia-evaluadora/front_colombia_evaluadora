import { QueryClient } from "@tanstack/react-query"
import { describe, expect, it, vi } from "vitest"

const postRow = vi.fn().mockResolvedValue({ id: 1 })
vi.mock("@/lib/eval-col-client", () => ({ evalCol: { postRow: (...a: unknown[]) => postRow(...a) } }))
vi.mock("@/lib/files", () => ({ postMultipart: vi.fn() }))

import "@/features/comunicaciones/chat/api/mutations/use-enviar-mensaje"
import { chatKeys } from "@/features/comunicaciones/chat/api/query-keys"
import type { Mensaje } from "@/features/comunicaciones/chat/api/types"
import { getOutboxHandler } from "@/lib/offline/outbox/registry"
import type { SendCtx } from "@/lib/offline/outbox/types"

describe("chat sin conexión", () => {
  const h = getOutboxHandler<{ conversacionId: number; texto: string; clientMessageId: string }>("chat.enviarMensaje")!

  it("el mensaje encolado se ve en la conversación como provisional", () => {
    const qc = new QueryClient()
    qc.setQueryData(chatKeys.mensajes(5), [])
    h.applyOptimistic!(qc, { conversacionId: 5, texto: "hola", clientMessageId: "c1" })
    const [m] = qc.getQueryData<Mensaje[]>(chatKeys.mensajes(5))!
    expect(m).toMatchObject({ texto: "hola", esPropio: true })
    expect(m.id).toBeLessThan(0)
  })

  it("al enviarse desde la cola reusa el CLIENT_MESSAGE_ID fijado al encolar (no se duplica)", async () => {
    await h.send({ conversacionId: 5, texto: "hola", clientMessageId: "c1" }, { idempotencyKey: "k", background: true } as SendCtx)
    expect(postRow.mock.calls[0][1]).toMatchObject({ TEXTO: "hola", CLIENT_MESSAGE_ID: "c1" })
    expect(postRow.mock.calls[0][2]).toMatchObject({ idempotencyBase: "k" })
  })

  it("los mensajes de una conversación salen en orden (misma entidad)", () => {
    expect(h.entityKey({ conversacionId: 5, texto: "a", clientMessageId: "x" })).toBe(h.entityKey({ conversacionId: 5, texto: "b", clientMessageId: "y" }))
  })
})
