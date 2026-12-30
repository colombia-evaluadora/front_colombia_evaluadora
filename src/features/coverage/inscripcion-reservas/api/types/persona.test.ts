import { describe, expect, it } from "vitest"

import { aPersona } from "@/features/coverage/inscripcion-reservas/api/types/persona"
import { createInitialMatriculaValues } from "@/features/coverage/matricula/utils/matricula-form-defaults"

describe("aPersona", () => {
  it("envía domicilio, lugares y datos laborales", () => {
    const base = createInitialMatriculaValues()
    const p = aPersona({
      ...base,
      student: { ...base.student, ethnicity: "12", birthPlace: { department: "", municipality: "50" } },
      studentAddress: { ...base.studentAddress, address: " Calle 1 ", neighborhood: "Centro", municipality: "51" },
      guardianEmployment: { ...base.guardianEmployment, profession: "Contadora" },
    })
    expect(p.estudiante).toMatchObject({
      fk_tresguardo: 12,
      fk_tmunicipio_nacimiento: 50,
      fk_tmunicipio_residencia: 51,
      direccion_residencia: "Calle 1",
      barrio_residencia: "Centro",
    })
    expect(p.acudiente.profesion).toBe("Contadora")
  })

  it("lo vacío no viaja, para no borrar lo que la persona ya tenía", () => {
    expect(JSON.stringify(aPersona(createInitialMatriculaValues()))).toBe('{"estudiante":{},"acudiente":{}}')
  })
})
