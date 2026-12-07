import { describe, expect, it } from "vitest"

import type { UnidadTematica } from "@/features/planeador/api/types/unidad-tematica"
import { infoGeneralUnidad, unirUnidadesCreadas, type DatosUnidadRapida } from "./unidad-info-general"

const u = (id: number) => ({ id }) as UnidadTematica

describe("unidad-info-general", () => {
  it("guarda los contenidos sin título", () => {
    const info = infoGeneralUnidad({
      nombre: "N",
      contenidos: ["a", "b"],
      objetivos: [],
      descripcion: "d",
      enunciadosDba: [],
      metodoCalculo: "PROMEDIO",
      gradoId: 1,
      grado: "g",
      asignaturaId: 2,
      asignatura: "as",
    } as unknown as DatosUnidadRapida)
    expect(info.contenidos).toEqual([{ descripcion: "a" }, { descripcion: "b" }])
    expect(info.status).toBe("programada")
  })

  it("descarta las creadas que el query ya trae", () => {
    expect(unirUnidadesCreadas([u(1), u(2)], [u(2), u(3)]).map((x) => x.id)).toEqual([1, 2, 3])
  })
})
