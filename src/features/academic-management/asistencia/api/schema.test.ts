import { describe, expect, it } from "vitest"

import { asistenciaManualSearchSchema } from "@/features/academic-management/asistencia/api/schema"

describe("asistenciaManualSearchSchema", () => {
  it("acepta la planilla abierta desde Seguimiento y descarta un origen desconocido", () => {
    expect(asistenciaManualSearchSchema.parse({ desde: "seguimiento" }).desde).toBe("seguimiento")
    expect(asistenciaManualSearchSchema.parse({ desde: "otro" }).desde).toBeUndefined()
  })
})
