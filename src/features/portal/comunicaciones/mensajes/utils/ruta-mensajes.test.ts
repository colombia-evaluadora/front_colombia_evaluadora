import { describe, expect, it } from "vitest"

import { aBusquedaChat, aBusquedaPortal } from "./ruta-mensajes"

describe("URL de Mensajes del portal", () => {
  it("conversacion se lee como canal", () => {
    expect(aBusquedaChat({ conversacion: 7, q: "tareas" })).toEqual({ canal: 7, q: "tareas" })
  })

  it("canal se escribe como conversacion y se descartan las claves que el portal no usa", () => {
    expect(aBusquedaPortal({ canal: 7, vista: "archivos", reporte: 3, q: "x" })).toEqual({ conversacion: 7, q: "x" })
  })
})
