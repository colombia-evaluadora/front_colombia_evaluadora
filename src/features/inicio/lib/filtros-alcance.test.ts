import { describe, expect, it } from "vitest"

import { FILTROS_INICIO_VACIOS } from "@/features/inicio/api/types/inicio"
import { filtrosEnAlcance } from "@/features/inicio/lib/filtros-alcance"

const disponibles = {
  establecimiento: [{ id: 1, nombre: "IE Central" }],
  sede: null,
  jornada: [{ id: 5, nombre: "Mañana" }],
  nivelEducativo: null,
  gradoGrupo: null,
}

describe("filtrosEnAlcance", () => {
  it("descarta los ids que no están entre las opciones de la persona", () => {
    const f = { ...FILTROS_INICIO_VACIOS, establecimiento: 99, sede: 3, jornada: 5 }
    expect(filtrosEnAlcance(f, disponibles)).toEqual({ ...FILTROS_INICIO_VACIOS, jornada: 5 })
  })

  it("conserva los que sí están", () => {
    const f = { ...FILTROS_INICIO_VACIOS, establecimiento: 1 }
    expect(filtrosEnAlcance(f, disponibles).establecimiento).toBe(1)
  })
})
