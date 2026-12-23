import { describe, expect, it } from "vitest"

import { lineaPerfil, partirLineaPerfil, perfilesDeRoles } from "./perfil"

const CUENTA = ["Funcionario · IE Central (Rector, Coordinador)", "Acudiente · Ana Pérez y Luis Pérez"]

describe("perfilesDeRoles", () => {
  it("varios roles de funcionario son un solo perfil (sin Cambiar de perfil)", () => {
    expect(perfilesDeRoles(["CEVAL-DOCENTE", "CEVAL-COORDINADOR", "CEVAL-RECTOR"])).toEqual(["FUNCIONARIO"])
  })

  it("funcionario y acudiente son dos perfiles, en el orden de la elección", () => {
    expect(perfilesDeRoles(["CEVAL-ACUDIENTE", "CEVAL-DOCENTE"])).toEqual(["FUNCIONARIO", "ACUDIENTE"])
  })

  it("acudiente y estudiante son dos perfiles del portal", () => {
    expect(perfilesDeRoles(["CEVAL-ESTUDIANTE", "CEVAL-ACUDIENTE"])).toEqual(["ACUDIENTE", "ESTUDIANTE"])
  })
})

describe("lineaPerfil", () => {
  it("toma la línea de Mi cuenta del perfil actual", () => {
    expect(lineaPerfil("ACUDIENTE", CUENTA)).toBe("Acudiente · Ana Pérez y Luis Pérez")
  })

  it("sin Mi cuenta, o sin línea para ese perfil, cae al nombre del perfil", () => {
    expect(lineaPerfil("FUNCIONARIO", undefined)).toBe("Funcionario")
    expect(lineaPerfil("ESTUDIANTE", CUENTA)).toBe("Estudiante")
  })
})

describe("partirLineaPerfil", () => {
  it("separa el cargo entre paréntesis en otro renglón (P.11)", () => {
    expect(partirLineaPerfil(CUENTA[0])).toEqual(["Funcionario · IE Central", "(Rector, Coordinador)"])
  })

  it("sin paréntesis queda en un renglón", () => {
    expect(partirLineaPerfil(CUENTA[1])).toEqual([CUENTA[1]])
    expect(partirLineaPerfil("Funcionario")).toEqual(["Funcionario"])
  })
})
