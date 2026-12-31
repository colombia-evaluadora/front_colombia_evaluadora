import { describe, expect, it } from "vitest"

import { changedPayload } from "./create"
import type { CurricularReferenceDraft } from "@/features/academic-management/curricular-references/api/types/curricular-reference"

const inicial: CurricularReferenceDraft = {
  name: "Referente",
  educationLevels: [{ id: 1, code: "", name: "Media" }],
  description: "Una descripción",
  level1: "DBA",
  level2: "Evidencia",
  pedagogicalApproach: { id: 67, code: "", name: "Evaluativo" },
  evaluationType: { id: 66, code: "", name: "Cuantitativa" },
  areaLabel: "Asignatura",
  areas: [],
  instrument: "Unidad temática",
  instrumentDescription: "",
  executionLabel: "Actividad",
  regulation: "Ley 115",
  active: true,
}

describe("changedPayload", () => {
  it("manda solo los campos editados", () => {
    expect(changedPayload({ ...inicial, executionLabel: "Momento" }, inicial)).toEqual({ ROTULO_EJECUCION: "Momento" })
  })
  it("un opcional vaciado viaja como texto vacío", () => {
    expect(changedPayload({ ...inicial, regulation: "" }, inicial)).toEqual({ NORMATIVIDAD: "" })
  })
  it("quitar todas las áreas viaja como lista vacía", () => {
    const conArea = { ...inicial, areas: [{ id: 5, code: "", name: "Lenguaje" }] }
    expect(changedPayload(inicial, conArea)).toEqual({ AREAS_IDS: [] })
  })
  it("los espacios de las orillas no son un cambio", () => {
    expect(changedPayload({ ...inicial, name: " Referente " }, inicial)).toEqual({})
  })
})
