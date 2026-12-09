import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { setupServer } from "msw/node"

import { portalPrematriculaHandlers } from "@/mocks/handlers/portal-prematricula"
import { toPrematricula } from "@/features/portal/prematricula/api/query/use-prematricula-query"
import { modoPrematricula } from "@/features/portal/prematricula/utils/modo"

// Portal del acudiente (W.5): el mock sigue el contrato del back (sso V508-V510) y la página decide la vista.
const server = setupServer(...portalPrematriculaHandlers)
beforeAll(() => server.listen({ onUnhandledRequest: "error" }))
afterAll(() => server.close())

const BASE = "http://localhost/api/eval-col/cobertura-academica/prematricula"

async function obtener(id: number) {
  const { rows } = (await (await fetch(`${BASE}/${id}`)).json()) as {
    rows: { datos: Parameters<typeof toPrematricula>[0] }[]
  }
  return toPrematricula(rows[0].datos)
}

const post = (url: string, body: unknown) =>
  fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  })

describe("prematrícula del portal (mock)", () => {
  it("la reserva de Reservar cupos abre el formulario y al confirmar pasa a la vista (W.5.PRE.1a → PRE.2)", async () => {
    const antes = await obtener(7001)
    expect(modoPrematricula(antes, false)).toBe("formulario")

    expect((await post(`${BASE}/7001`, { FK_TLV_DECISION: 9101 })).ok).toBe(true)
    const despues = await obtener(7001)
    expect(despues.reserva?.confirmadaAcudiente).toBe(true)
    expect(modoPrematricula(despues, false)).toBe("vista")
  })

  it("Cancelar prematrícula libera con La familia desiste y vuelve al formulario (W.5.PRE.2a)", async () => {
    expect((await post(`${BASE}/7001/cancelar`, {})).ok).toBe(true)
    const p = await obtener(7001)
    expect(p.reserva).toMatchObject({ estado: "LIBERADA", motivoLiberacion: "FAMILIA_DESISTE" })
    expect(modoPrematricula(p, false)).toBe("formulario")
  })

  it("con No renovación no acepta Continúa (W.5.EXC.1)", async () => {
    const p = await obtener(7002)
    expect(p.noRenovacion).toBe(true)
    expect((await post(`${BASE}/7002`, { FK_TLV_DECISION: 9101 })).status).toBe(400)
  })

  it("verifica el documento del hermano en el destino (W.5.EXC.2)", async () => {
    const verificar = async (doc: string) =>
      (
        (await (
          await post(`${BASE}/7002/verificar-hermano`, {
            DOCUMENTO: doc,
            FK_TESTABLECIMIENTO_DESTINO: 31,
          })
        ).json()) as {
          rows: { verificado: boolean }[]
        }
      ).rows[0].verificado
    expect(await verificar("1098000222")).toBe(true)
    expect(await verificar("1098000111")).toBe(false)
  })

  it("el traslado queda Pendiente y se cancela desde el portal (W.5.TRA.1)", async () => {
    const traslado = {
      FK_TESTABLECIMIENTO_DESTINO: 31,
      FK_TLV_MOTIVO_TRASLADO: 9201,
      TIENE_HERMANO: false,
      AUTORIZA_DATOS: true,
    }
    expect(
      (await post(`${BASE}/7002`, { FK_TLV_DECISION: 9102, TRASLADO: JSON.stringify(traslado) }))
        .ok,
    ).toBe(true)
    const p = await obtener(7002)
    expect(p.reserva?.traslado?.estado).toBe("PENDIENTE")
    expect(modoPrematricula(p, false)).toBe("vista")

    const res = await post(
      `http://localhost/api/eval-col/cobertura-academica/reservas-cupo/${p.reserva?.id}/traslado/cancelar`,
      {},
    )
    expect(res.ok).toBe(true)
    expect((await obtener(7002)).reserva?.traslado?.estado).toBe("CANCELADO")
  })
})
