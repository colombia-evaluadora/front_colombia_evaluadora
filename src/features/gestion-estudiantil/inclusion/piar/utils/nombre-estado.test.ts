import { describe, expect, it } from "vitest"

import { nombreEstado, rotuloInformeAnual } from "@/features/gestion-estudiantil/inclusion/piar/utils/piar"

describe("textos del PIAR", () => {
  it("muestra el nombre del estado, no el código", () => {
    expect(nombreEstado("REVISION_CONCLUIDA")).toBe("Revisión concluida sin ajustes")
  })
  it("rotula el informe anual según el nivel del grado", () => {
    expect(rotuloInformeAnual(true)).toBe("Informe anual de proceso pedagógico")
    expect(rotuloInformeAnual(false)).toBe("Informe anual de competencias")
  })
})
