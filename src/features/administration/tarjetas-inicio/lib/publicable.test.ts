import { describe, expect, it } from "vitest"

import { MENSAJES, type Tarjeta } from "@/features/administration/tarjetas-inicio/api/types"
import { motivoNoPublicable } from "@/features/administration/tarjetas-inicio/lib/publicable"

const tarjeta = (cambio: Partial<Tarjeta> = {}) =>
  ({ roles: [1], bloque: "INDICADORES", queMide: "INDICADOR", listado: null, ...cambio }) as Tarjeta

describe("motivoNoPublicable", () => {
  it("deja publicar lo que el back puede calcular", () => {
    expect(motivoNoPublicable(tarjeta(), [])).toBeNull()
    expect(motivoNoPublicable(tarjeta({ noPublicable: null }), [])).toBeNull()
  })

  it("muestra el motivo del back, después de la falta de roles", () => {
    const noPublicable = "Este indicador aún no se puede calcular."
    expect(motivoNoPublicable(tarjeta({ noPublicable }), [])).toBe(noPublicable)
    expect(motivoNoPublicable(tarjeta({ noPublicable, roles: [] }), [])).toBe(MENSAJES.sinRoles)
  })
})
