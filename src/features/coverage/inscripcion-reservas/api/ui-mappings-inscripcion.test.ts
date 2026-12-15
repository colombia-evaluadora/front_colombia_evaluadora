import { describe, expect, it } from "vitest"

import { etiquetaOpcion } from "@/features/coverage/inscripcion-reservas/api/ui-mappings-inscripcion"

describe("etiquetaOpcion (Cobertura 3.3)", () => {
  it("muestra el estado de la reserva de una opción Admitida", () => {
    const o = { estadoOpcion: "ADMITIDA", estadoInscripcion: "ADMITIDA" } as const
    expect(etiquetaOpcion({ ...o, estadoReserva: "RESERVADA" })).toBe("Admitida · Reservada")
    expect(etiquetaOpcion({ ...o, estadoReserva: "LIBERADA" })).toBe("Admitida · Liberada")
    expect(etiquetaOpcion({ ...o, estadoReserva: null })).toBe("Admitida")
  })

  it("dice que eligió otro establecimiento solo con la elección ya hecha", () => {
    const o = { estadoOpcion: "DESCARTADA", otroEstablecimiento: true } as const
    expect(etiquetaOpcion({ ...o, estadoInscripcion: "ADMITIDA" })).toBe("Descartada · eligió otro establecimiento")
    expect(etiquetaOpcion({ ...o, estadoInscripcion: "ANULADA" })).toBe("Descartada")
    expect(etiquetaOpcion({ ...o, estadoInscripcion: "ADMITIDA", otroEstablecimiento: false })).toBe("Descartada")
  })
})
