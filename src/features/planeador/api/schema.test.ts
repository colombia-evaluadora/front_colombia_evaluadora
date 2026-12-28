import { describe, expect, it } from "vitest"

import { planeadorSearchSchema } from "@/features/planeador/api/schema"

describe("planeadorSearchSchema.actividad", () => {
  it("acepta el número de un enlace ?actividad=123 y no inventa uno si falta", () => {
    expect(planeadorSearchSchema.parse({ actividad: 123 }).actividad).toBe("123")
    expect(planeadorSearchSchema.parse({}).actividad).toBeUndefined()
  })
})
