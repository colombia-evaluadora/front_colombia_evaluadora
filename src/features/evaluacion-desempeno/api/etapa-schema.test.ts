import { describe, expect, it } from "vitest"

import { makeEtapaFormSchema } from "@/features/evaluacion-desempeno/api/schema"

const etapa = { nombre: "", inicio: "2026-01-19", fin: "2026-03-13", peso: Number.NaN }

describe("makeEtapaFormSchema", () => {
  it("acepta sin peso las etapas que no lo llevan", () => {
    const schema = makeEtapaFormSchema([], {})
    expect(schema.safeParse({ ...etapa, tipo: "PLANEACION" }).success).toBe(true)
    expect(schema.safeParse({ ...etapa, tipo: "NOTIFICACION_RECURSOS" }).success).toBe(true)
    expect(schema.safeParse({ ...etapa, tipo: "SEGUIMIENTO", nombre: "Seguimiento anual" }).success).toBe(true)
  })

  it("exige el peso en las valoraciones", () => {
    const r = makeEtapaFormSchema([], {}).safeParse({ ...etapa, tipo: "VALORACION_FINAL" })
    expect(r.error?.issues.map((i) => i.message)).toEqual(["El peso es obligatorio en las valoraciones."])
  })
})
