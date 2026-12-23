import { describe, expect, it } from "vitest"

import { parseSpecialtyBlock, parseStatusBlock } from "@/features/establishment/campuses/lib/blocks"

describe("bloqueos de sedes", () => {
  it("separa la sede y los períodos de inactivar", () => {
    expect(
      parseStatusBlock(
        "No se puede inactivar la sede Sede 2 porque tiene períodos académicos en Inscripciones o Abiertos: 2027 · Tarde · Anual · C1 · Abierto.",
      ),
    ).toEqual({ campus: "Sede 2", periods: ["2027 · Tarde · Anual · C1 · Abierto"] })
  })

  it("separa la especialidad, sus dependencias y el cierre", () => {
    expect(
      parseSpecialtyBlock(
        "No se puede eliminar la especialidad Comercial porque la usan: 2 asignaturas: Contabilidad y Gestión empresarial (IE Central · 2027 · Mañana · Anual · C1); 38 matrículas con Carácter/Especialidad/Énfasis Comercial. Puede inactivarla.",
      ),
    ).toEqual({
      specialty: "Comercial",
      items: [
        "2 asignaturas: Contabilidad y Gestión empresarial (IE Central · 2027 · Mañana · Anual · C1)",
        "38 matrículas con Carácter/Especialidad/Énfasis Comercial",
      ],
      closing: "Puede inactivarla.",
    })
  })

  it("otros errores no son bloqueos", () => {
    expect(parseStatusBlock("Error inesperado")).toBeNull()
    expect(parseSpecialtyBlock("Error inesperado")).toBeNull()
  })
})
