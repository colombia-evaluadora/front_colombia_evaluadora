import { describe, expect, it } from "vitest"

import { avisoColaReciente, marcarSiAvisoCola, QUEUED_MESSAGE } from "@/lib/offline/outbox/aviso-cola"
import { resolveSuccessMessage } from "@/lib/server-message"

describe("un solo aviso de cambio en cola", () => {
  it("si la pantalla ya mostró «Guardado en este equipo…», el aviso general no se repite", () => {
    marcarSiAvisoCola("Otro mensaje")
    resolveSuccessMessage(QUEUED_MESSAGE, "success")
    expect(avisoColaReciente()).toBe(true)
    expect(avisoColaReciente(0)).toBe(false)
  })
})
