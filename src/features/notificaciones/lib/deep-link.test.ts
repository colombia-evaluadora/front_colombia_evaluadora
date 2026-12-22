import { describe, expect, it } from "vitest"

import { DEEP_LINK_FALLBACK, safeDeepLink } from "@/features/notificaciones/lib/deep-link"

describe("safeDeepLink › alias", () => {
  it("lleva /app/cuenta (AUTORIZACION_PENDIENTE) a Mi cuenta conservando la sección", () => {
    expect(safeDeepLink("/app/cuenta?seccion=autorizaciones")).toBe("/app/mi-cuenta?seccion=autorizaciones")
    expect(safeDeepLink("/app/cuenta/")).toBe("/app/mi-cuenta")
  })

  it("corrige los enlaces de Gestión estudiantil de los avisos ya entregados", () => {
    const ge = "/app/gestion-estudiantil"
    expect(safeDeepLink(`${ge}/convivencia/proceso/7`)).toBe(`${ge}/convivencia/procesos/7`)
    expect(safeDeepLink(`${ge}/orientacion/remisiones/9`)).toBe(`${ge}/inclusion-orientacion?tab=orientacion`)
    expect(safeDeepLink(`${ge}/orientacion`)).toBe(`${ge}/inclusion-orientacion?tab=orientacion`)
    expect(safeDeepLink(`${ge}/inclusion/piar`)).toBe(`${ge}/inclusion-orientacion`)
  })

  it("no toca las rutas de Gestión estudiantil que ya son buenas", () => {
    const ge = "/app/gestion-estudiantil"
    for (const ruta of [
      `${ge}/convivencia/procesos/7`,
      `${ge}/convivencia/procesos/nuevo`,
      `${ge}/inclusion/piar/5`,
      `${ge}/inclusion/orientacion/atencion/3`,
    ])
      expect(safeDeepLink(ruta)).toBe(ruta)
  })

  it("no toca otras rutas que empiezan igual", () => {
    expect(safeDeepLink("/app/cuentas-x?a=1")).toBe("/app/cuentas-x?a=1")
    expect(safeDeepLink("https://x.com/app/cuenta")).toBe(DEEP_LINK_FALLBACK)
  })
})
