import { describe, expect, it } from "vitest"

import { esObservacionReservada } from "@/features/gestion-estudiantil/observador/api/ui-mappings"

describe("esObservacionReservada", () => {
  it("marca reservada una Tipo II/III que llega sin Observación", () => {
    expect(esObservacionReservada({ confidencial: true, observacion: null })).toBe(true)
  })

  it("no la marca si llega con Observación o no es confidencial", () => {
    expect(esObservacionReservada({ confidencial: true, observacion: "Agredió a un compañero." })).toBe(false)
    expect(esObservacionReservada({ confidencial: false, observacion: null })).toBe(false)
  })
})
