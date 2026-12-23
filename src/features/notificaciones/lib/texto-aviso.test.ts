import { describe, expect, it } from "vitest"

import { sinPuntoDoble } from "@/features/notificaciones/lib/texto-aviso"

describe("sinPuntoDoble", () => {
  it("deja un solo punto tras a. m. y p. m.", () => {
    expect(sinPuntoDoble("Cierra a las 8:00 a. m..")).toBe("Cierra a las 8:00 a. m.")
    expect(sinPuntoDoble("Hasta las 4:30 p. m.. Gracias")).toBe("Hasta las 4:30 p. m. Gracias")
  })

  it("no toca textos normales ni vacíos", () => {
    expect(sinPuntoDoble("Hasta pronto...")).toBe("Hasta pronto...")
    expect(sinPuntoDoble(null)).toBe("")
  })
})
