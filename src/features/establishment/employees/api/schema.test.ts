import { describe, expect, it } from "vitest"

import { buildFuncionarioFormSchema, type FuncionarioFormValues } from "@/features/establishment/employees/api/schema"

// Agregar una persona que ya existe: el formulario bloquea su identidad y su contacto, y la validación
// no debe exigir campos que ya no se muestran (si no, Guardar no hacía nada).
const persona: FuncionarioFormValues = {
  documentTypeId: 1,
  documentTypeCode: "CC",
  identification: "1098765432",
  firstName: "Ana",
  middleName: "",
  lastName: "Pérez",
  secondLastName: "",
  email: "",
  phone: "",
  birthDate: "1985-04-10",
  genderId: 2,
  employeeClassId: null,
  teachingLevelId: null,
  statuteId: null,
  gradeId: null,
  educationLevelId: null,
  fundingSourceId: null,
  employmentTypeId: null,
  address: "",
}

describe("buildFuncionarioFormSchema", () => {
  it("lee los bloqueos al validar: con la persona encontrada ya no exige el correo", () => {
    const locks = { identityLocked: false, contactLocked: false }
    const schema = buildFuncionarioFormSchema(locks)
    expect(schema.safeParse(persona).success).toBe(false)

    locks.identityLocked = true
    locks.contactLocked = true
    expect(schema.safeParse(persona).success).toBe(true)
  })

  it("una persona nueva sigue necesitando el correo", () => {
    const schema = buildFuncionarioFormSchema({ identityLocked: false, contactLocked: false })
    const r = schema.safeParse(persona)
    expect(r.success).toBe(false)
    expect(r.error?.issues.map((i) => i.path[0])).toContain("email")
  })
})
