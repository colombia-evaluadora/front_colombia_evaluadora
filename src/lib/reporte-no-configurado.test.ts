import { describe, expect, it } from "vitest"

import { avisarSiReporteNoConfigurado, cerrarAvisoReporteNoConfigurado, esReporteNoConfigurado } from "./reporte-no-configurado"

const TEXTO = "Constancia de estudio no está configurado. Pida al Superadministrador que lo registre y lo active en Configuración de Reportes."

describe("reporte no configurado (P.10)", () => {
  it("reconoce el texto de la Regla 13 y no otros errores", () => {
    expect(esReporteNoConfigurado(TEXTO)).toBe(true)
    expect(esReporteNoConfigurado("El instrumento de esta actividad no está configurado.")).toBe(false)
    expect(esReporteNoConfigurado(undefined)).toBe(false)
  })

  it("solo abre el aviso con ese texto", () => {
    expect(avisarSiReporteNoConfigurado("Error de red")).toBe(false)
    expect(avisarSiReporteNoConfigurado(TEXTO)).toBe(true)
    cerrarAvisoReporteNoConfigurado()
  })
})
