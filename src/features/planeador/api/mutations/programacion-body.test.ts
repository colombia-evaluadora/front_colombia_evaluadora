import { describe, expect, it } from "vitest"

import { programacionBody } from "@/features/planeador/api/mutations/programacion-body"
import { crearActividadVacia } from "@/features/planeador/lib/empty-actividad"

const actividad = (over: Record<string, unknown>) => ({ ...crearActividadVacia(), ...over }) as Parameters<typeof programacionBody>[0]

describe("programacionBody: herramientas del espacio", () => {
  it("con Espacio interno manda la lista vacía cuando se quitaron todas", () => {
    expect(programacionBody(actividad({ espacioInteraccionValor: "INTERNO", herramientasEspacio: [] }))).toHaveProperty(
      "HERRAMIENTAS_ESPACIO",
      [],
    )
  })

  it("manda las elegidas", () => {
    expect(programacionBody(actividad({ espacioInteraccionValor: "INTERNO", herramientasEspacio: ["CHAT"] })).HERRAMIENTAS_ESPACIO).toEqual(["CHAT"])
  })

  it("sin Espacio interno no manda nada", () => {
    expect(programacionBody(actividad({ espacioInteraccionValor: "EXTERNO", herramientasEspacio: [] }))).not.toHaveProperty("HERRAMIENTAS_ESPACIO")
  })
})
