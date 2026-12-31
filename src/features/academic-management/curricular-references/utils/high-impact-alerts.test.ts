import { describe, expect, it } from "vitest"

import type { CurricularReferenceImpact } from "@/features/academic-management/curricular-references/api/query/fetch-impact"
import type { CurricularReferenceDraft } from "@/features/academic-management/curricular-references/api/types/curricular-reference"
import { nombreVisible } from "@/features/academic-management/curricular-references/api/ui-mappings"
import { backendErrorField } from "@/features/academic-management/curricular-references/utils/form-errors"
import { buildHighImpactAlerts } from "@/features/academic-management/curricular-references/utils/high-impact-alerts"

const inicial: CurricularReferenceDraft = {
  name: "Referente",
  educationLevels: [{ id: 1, code: "", name: "Preescolar" }],
  description: "",
  level1: "DBA",
  level2: "Evidencia",
  pedagogicalApproach: { id: 1, code: "EVALUATIVO", name: "Evaluativo" },
  evaluationType: { id: 2, code: "", name: "Cuantitativa" },
  areaLabel: "Asignatura",
  areas: [{ id: 7, code: "", name: "Lenguaje" }],
  instrument: "Proyecto pedagógico",
  instrumentDescription: "",
  executionLabel: "Momento",
  regulation: "",
  active: true,
}

const sinUso: CurricularReferenceImpact = {
  units: 0,
  activities: 0,
  gradedActivities: 0,
  contentUnits: 0,
  contentActivities: 0,
  levelUnits: 0,
  levelActivities: 0,
  levelComponents: 0,
  areaUnits: 0,
  areaActivities: 0,
  areaComponents: 0,
}

describe("modales de alto impacto", () => {
  it("concuerda con los rótulos y marca en rojo el paso a Formativo", () => {
    const [alerta] = buildHighImpactAlerts(
      ["pedagogicalApproach"],
      inicial,
      { ...inicial, pedagogicalApproach: { id: 3, code: "FORMATIVO", name: "Formativo" }, evaluationType: { id: 4, code: "", name: "Cualitativa" } },
      { ...sinUso, units: 2, activities: 26 },
    )

    expect(alerta.destructive).toBe(true)
    expect(alerta.message).toContain("los momentos evaluativos existentes")
    expect(alerta.message).toContain("de los proyectos pedagógicos dejarán")
    expect(alerta.message).toContain("afecta 26 momentos")
  })

  it("con un solo registro habla en singular", () => {
    const [alerta] = buildHighImpactAlerts(["executionLabel"], inicial, { ...inicial, executionLabel: "Fase" }, { ...sinUso, activities: 1 })

    expect(alerta.message).toContain("1 momento existente: pasará a llamarse Fase")
  })

  it("con contenido registrado, retirar un nivel o un área bloquea", () => {
    const alertas = buildHighImpactAlerts(
      ["educationLevels", "areas"],
      inicial,
      { ...inicial, educationLevels: [], areas: [] },
      { ...sinUso, levelComponents: 2, areaComponents: 1 },
    )

    expect(alertas.map((alerta) => alerta.kind)).toEqual(["block", "block"])
    expect(alertas[0].message).toContain("(2 DBA)")
  })
})

describe("errores del backend sobre áreas", () => {
  it.each([
    "No se pueden agregar áreas o dimensiones: hay contenido registrado sin área (DBA: 2).",
    'No se puede quitar el área o dimensión "X": hay contenido registrado en las áreas retiradas (DBA: 1).',
  ])("%s", (mensaje) => {
    expect(backendErrorField(mensaje)).toBe("areas")
  })
})

describe("nombreVisible", () => {
  it.each([
    ["QA90 Lenguaje", "QA90 Lenguaje"],
    ["Jardin II o B", "Jardin II o B"],
    ["PRIMERO", "Primero"],
    ["JARDIN II", "Jardin II"],
  ])("%s → %s", (entrada, salida) => {
    expect(nombreVisible(entrada)).toBe(salida)
  })
})
