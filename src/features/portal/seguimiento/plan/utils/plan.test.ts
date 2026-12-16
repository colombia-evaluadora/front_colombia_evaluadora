import { describe, expect, it } from "vitest"

import { CHIP_PLAN, subtituloPiar } from "@/features/portal/seguimiento/plan/utils/plan"

describe("plan", () => {
  it("subtítulo del PIAR", () =>
    expect(subtituloPiar("2027-03-12", "1.1")).toBe("Acta de acuerdo del 12/03/2027 · versión 1.1"))
  it("cada estado tiene etiqueta", () => expect(CHIP_PLAN.PROPUESTO.etiqueta).toBe("Propuesto"))
})
