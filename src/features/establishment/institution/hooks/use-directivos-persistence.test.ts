// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot } from "react-dom/client"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { registerFuncionario } from "@/features/establishment/employees/api/mutations/use-register-funcionario"
import { createEmptyPerson } from "@/features/establishment/employees/api/types/person"
import { useDirectivosPersistence } from "@/features/establishment/institution/hooks/use-directivos-persistence"

vi.mock("@/features/establishment/employees/api/mutations/use-register-funcionario", () => ({
  registerFuncionario: vi.fn(async () => ({ pkFuncionario: 7, email: "ana@example.com", mensajeInvitacion: null })),
  cancelarFuncionarioPendiente: vi.fn(),
}))
vi.mock("@/features/establishment/employees/api/mutations/use-create-with-person", () => ({ useCreateWithPerson: () => ({ mutateAsync: vi.fn() }) }))
vi.mock("@/config/env", async (original) => {
  const real = await original<typeof import("@/config/env")>()
  return { ...real, env: { ...real.env, ENABLE_API_MOCKING: false } }
})

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function directivos() {
  const salida: { actual?: ReturnType<typeof useDirectivosPersistence> } = {}
  function Sonda() {
    Object.assign(salida, { actual: useDirectivosPersistence(vi.fn()) })
    return null
  }
  act(() => createRoot(document.createElement("div")).render(createElement(Sonda)))
  return salida.actual!
}

describe("useDirectivosPersistence", () => {
  beforeEach(() => vi.mocked(registerFuncionario).mockClear())

  it("no registra a la secretaria si solo trae el tipo de documento y el género precargados", async () => {
    const persona = { ...createEmptyPerson(), documentType: { id: 1, code: "CC", name: "Cédula" }, gender: { id: 2, name: "Femenino" } } as never
    expect(await directivos().persistPersonIfAny(persona, null, "Secretaria", null, null)).toBeNull()
    expect(registerFuncionario).not.toHaveBeenCalled()
  })

  it("registra a la secretaria diligenciada", async () => {
    const persona = { ...createEmptyPerson(), identification: "1000000001", firstName: "Ana", lastName: "Ruiz", email: "ana@example.com" } as never
    expect((await directivos().persistPersonIfAny(persona, null, "Secretaria", null, null))?.person.id).toBe(7)
  })
})
