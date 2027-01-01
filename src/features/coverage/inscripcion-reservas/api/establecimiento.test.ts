import { describe, expect, it } from "vitest"

import { establecimientosDe, establecimientoVigente } from "@/features/coverage/inscripcion-reservas/api/establecimiento"

const SEDES = [
  { nombre: "Sede 2", fk_establecimiento: 2, establecimiento: "Villa Estadio" },
  { nombre: "Sede principal", fk_establecimiento: 2, establecimiento: "Villa Estadio" },
  { nombre: "Anexa", fk_establecimiento: 1 },
]

describe("establecimientosDe", () => {
  it("uno por establecimiento, por nombre, con el nombre conocido o el de la sede", () => {
    expect(establecimientosDe(SEDES, new Map([[1, "Niño Jesús"]]))).toEqual([
      { id: 1, nombre: "Niño Jesús" },
      { id: 2, nombre: "Villa Estadio" },
    ])
    expect(establecimientosDe(SEDES)[0]).toEqual({ id: 1, nombre: "Anexa" })
  })
})

describe("establecimientoVigente", () => {
  it("respeta el elegido solo si está en su alcance", () => {
    expect(establecimientoVigente(SEDES, 1)).toBe(1)
    expect(establecimientoVigente(SEDES, 9)).toBe(2)
    expect(establecimientoVigente(SEDES, null)).toBe(2)
    expect(establecimientoVigente([], 1)).toBeNull()
  })
})
