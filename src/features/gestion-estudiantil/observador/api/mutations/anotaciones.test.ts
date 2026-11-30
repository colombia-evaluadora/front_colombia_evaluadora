import { QueryClient } from "@tanstack/react-query"
import { beforeEach, describe, expect, it, vi } from "vitest"

const post = vi.fn()
const putRow = vi.fn()
const postRow = vi.fn()
vi.mock("@/lib/api-client", () => ({ api: { post: (...a: unknown[]) => post(...a) } }))
vi.mock("@/lib/eval-col-client", () => ({
  evalCol: { putRow: (...a: unknown[]) => putRow(...a), postRow: (...a: unknown[]) => postRow(...a) },
}))
vi.mock("@/lib/report-client", () => ({ downloadReport: vi.fn() }))

import "@/features/gestion-estudiantil/observador/api/mutations/anotaciones"
import { observadorKeys } from "@/features/gestion-estudiantil/observador/api/query-keys"
import type { AnotacionRow } from "@/features/gestion-estudiantil/observador/api/types"
import { getOutboxHandler } from "@/lib/offline/outbox/registry"
import type { SendCtx } from "@/lib/offline/outbox/types"

const ctx = { idempotencyKey: "clave-fija", capturedAt: 0, background: true } as SendCtx
const fila = { id: 7, fecha: "2026-11-01", observacion: "antes", anulada: false, puede_modificar: true, puede_anular: true } as AnotacionRow

beforeEach(() => {
  post.mockReset().mockResolvedValue({ rows: [{ id: 1 }, { id: 2 }] })
  putRow.mockReset().mockResolvedValue({})
  postRow.mockReset().mockResolvedValue({})
})

describe("Observador sin conexión (outbox)", () => {
  it("crear se envía como escritura con la Idempotency-Key fija de la op (el reintento no duplica)", async () => {
    const h = getOutboxHandler("observador.crear")!
    const r = await h.send(
      { matriculas: [1, 2], fecha: "2026-11-02", comportamientoId: 3, observacion: " hola ", preocupaPermanencia: false, requiereMediacion: true },
      ctx,
    )
    expect(r).toEqual([{ id: 1 }, { id: 2 }])
    const [url, body, config] = post.mock.calls[0]
    expect(url).toBe("/eval-col/gestion-estudiantil/observador")
    expect(body).toMatchObject({ FK_MATRICULAS: [1, 2], OBSERVACION: "hola", REQUIERE_MEDIACION: true })
    expect(config.headers["Idempotency-Key"]).toBe("clave-fija")
  })

  it("modificar y anular comparten entidad (salen en orden) y dos modificaciones se fusionan en la última", () => {
    const actualizar = getOutboxHandler<{ id: number; observacion: string }>("observador.actualizar")!
    const anular = getOutboxHandler<{ id: number; motivo: string }>("observador.anular")!
    expect(actualizar.entityKey({ id: 7, observacion: "" })).toBe(anular.entityKey({ id: 7, motivo: "" }))
    expect(actualizar.coalesce?.({ id: 7, observacion: "a" }, { id: 7, observacion: "b" })).toEqual({ id: 7, observacion: "b" })
  })

  it("modificar y anular se ven en el detalle y en los listados antes de sincronizar", () => {
    const qc = new QueryClient()
    qc.setQueryData(observadorKeys.detalle(7), fila)
    qc.setQueryData(observadorKeys.lista({ pageIndex: 0 }), { rows: [fila, { ...fila, id: 8 }] })
    qc.setQueryData(observadorKeys.codigos(1), [{ id: 9, codigo: "N-9", descripcion: "Nueva", tipo_nombre: "Negativa" }])

    getOutboxHandler("observador.actualizar")!.applyOptimistic!(qc, {
      id: 7,
      fecha: "2026-11-05",
      comportamientoId: 9,
      observacion: " después ",
      preocupaPermanencia: true,
    })
    expect(qc.getQueryData<AnotacionRow>(observadorKeys.detalle(7))).toMatchObject({ observacion: "después", codigo: "N-9", preocupa_permanencia: true })

    getOutboxHandler("observador.anular")!.applyOptimistic!(qc, { id: 7, motivo: "error" })
    const lista = qc.getQueryData<{ rows: AnotacionRow[] }>(observadorKeys.lista({ pageIndex: 0 }))!
    expect(lista.rows[0]).toMatchObject({ anulada: true, motivo_anulacion: "error", puede_modificar: false })
    expect(lista.rows[1].anulada).toBe(false)
  })
})
