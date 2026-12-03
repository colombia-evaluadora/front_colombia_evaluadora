import { describe, expect, it } from "vitest"

import {
  alcanceSedes,
  avisoSuspension,
  etiquetaOrigen,
  etiquetaSedes,
} from "@/features/comunicaciones/chat/lib/suspension-mensajeria"

describe("alcanceSedes", () => {
  it("una sede", () => {
    expect(alcanceSedes(["Principal"], false)).toBe("la sede Principal")
  })

  it("varias sedes", () => {
    expect(alcanceSedes(["Norte", "Principal", "Sur"], false)).toBe("las sedes Norte, Principal y Sur")
  })

  it("sin sedes (anterior a 4.7) o todas", () => {
    expect(alcanceSedes([], false)).toBe("todas sus sedes")
    expect(alcanceSedes(["Principal"], true)).toBe("todas sus sedes")
  })
})

describe("avisoSuspension", () => {
  it("no menciona el motivo ni quién la aplicó", () => {
    expect(avisoSuspension(["Principal"], false)).toBe(
      "No puede enviar mensajes internos en la sede Principal. Puede seguir recibiendo y leyendo mensajes, consultar su historial y recibir comunicados.",
    )
  })
})

describe("etiquetas de la lista de suspensiones", () => {
  it("origen", () => {
    expect(etiquetaOrigen("REPORTE")).toBe("Reporte de conversación")
    expect(etiquetaOrigen("DIRECTA")).toBe("Directa")
  })

  it("sedes", () => {
    expect(etiquetaSedes([{ nombre: "Norte" }, { nombre: "Sur" }], false)).toBe("Norte, Sur")
    expect(etiquetaSedes([], true)).toBe("Todas")
  })
})
