import { describe, expect, it } from "vitest"

import { encabezadoBitacora } from "@/features/bitacora/api/mutations/exportar-bitacora"

describe("encabezadoBitacora", () => {
  it("lleva el establecimiento y el autor en un módulo de establecimiento", () => {
    const e = encabezadoBitacora("ESTABLECIMIENTO", { establecimiento: "IE Central", autor: "Laura (Superadministrador)" })
    expect(e).toMatchObject({ titulo: "IE Central", autor: "Laura (Superadministrador)" })
    expect(e.subtitulo.startsWith("Bitácora · ")).toBe(true)
    expect(e).not.toHaveProperty("plataforma")
  })

  it("en Administración del Sistema usa el logo de la plataforma, sin establecimiento", () => {
    const e = encabezadoBitacora("ADMINISTRACION", { establecimiento: "IE Central" })
    expect(e).toMatchObject({ plataforma: "S" })
    expect(e).not.toHaveProperty("titulo")
  })
})
